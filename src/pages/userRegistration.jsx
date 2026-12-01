import React, { useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Mail, RefreshCw } from "lucide-react";
import AsyncSelect from "react-select/async";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import logo from "../assets/core_stack_logo.svg";

const RegistrationForm = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [selectedOption, setSelectedOption] = useState(null);

  const [showPasswordRules, setShowPasswordRules] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const apiBaseUrl = (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    password_confirm: "",
    first_name: "",
    last_name: "",
    contact_number: "",
    organization: "",
    account_type: "",
    gender: "",
    age: "",
    education: "",
  });

  const passwordRequirements = [
    "At least 8 characters long",
    "At least 1 number",
    "At least 1 lowercase letter",
    "At least 1 uppercase letter",
    "At least 1 special character (^ $ * . [ ] { } ( ) ? - \" ! @ # % & / \\ , < > ' : ; | _ ~ ` + =)",
  ];

  const [errors, setErrors] = useState({});

  const loadOrganization = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/auth/register/available_organizations`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
          },
        }
      );
      const data = await response.json();
      return [
        ...data.map((org) => ({
          value: org.id,
          label: org.name,
        })),
        {
          value: "other_org",
          label: "Other (Not Listed)",
        },
      ];
    } catch (error) {
      console.error("Error fetching organizations:", error);
      return [];
    }
  };

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;

    if (name === "username" && /^\d+$/.test(value)) {
      value = value.slice(0, 10);
    }

    setFormData({
      ...formData,
      [name]: value,
    });
    setErrors((prevErrors) => ({
      ...prevErrors,
      [name]: value ? "" : prevErrors[name],
    }));
  };

  const handleUsernameBlur = () => {
    const { username, contact_number, email } = formData;

    if (/^\d{10}$/.test(username) && !contact_number) {
      setFormData((prev) => ({ ...prev, contact_number: username }));
    }

    if (
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(username) &&
      !email
    ) {
      setFormData((prev) => ({ ...prev, email: username }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.first_name) newErrors.first_name = "First name is required";
    if (!formData.last_name) newErrors.last_name = "Last name is required";
    if (!formData.username) newErrors.username = "User name is required";
    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(formData.email)
    ) {
      newErrors.email = "Invalid email format";
    }
    if (formData.contact_number) {
      if (!/^\d{10}$/.test(formData.contact_number)) {
        newErrors.contact_number = "Enter a valid 10-digit contact number";
      }
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }

    if (formData.password !== formData.password_confirm) {
      newErrors.password_confirm = "Passwords do not match";
    }

    if (formData.account_type === "org" && !formData.organization) {
      newErrors.organization = "Organization is required";
    }
    if (!formData.gender) newErrors.gender = "Gender is required";

    if (!formData.age) {
      newErrors.age = "Age is required";
    } else if (!/^\d+$/.test(formData.age)) {
      newErrors.age = "Only numbers are allowed";
    } else if (Number(formData.age) <= 0) {
      newErrors.age = "Enter a valid age";
    }

    if (!formData.education) {
      newErrors.education = "Education is required";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
    } else {
      const registrationData = new FormData();

      registrationData.append("username", formData.username);
      registrationData.append("email", formData.email);
      registrationData.append("password", formData.password);
      registrationData.append("password_confirm", formData.password_confirm);
      registrationData.append("first_name", formData.first_name);
      registrationData.append("last_name", formData.last_name);
      registrationData.append("contact_number", formData.contact_number);
      registrationData.append("account_type", formData.account_type);
      registrationData.append("gender", formData.gender);
      registrationData.append("age", formData.age);
      registrationData.append("education_qualification", formData.education);

      if (formData.organization) {
        registrationData.append("organization", formData.organization);
      }

      try {
        const response = await fetch(
          `${apiBaseUrl}/api/v1/auth/register/?source=dashboard`,
          {
            method: "POST",
            headers: {
              "ngrok-skip-browser-warning": "420",
            },
            body: registrationData,
          }
        );

        if (response.ok) {
          const data = await response.json();
          const registeredEmail = data?.user?.email || formData.email;

          if (data?.email_verification_required) {
            setVerificationEmail(registeredEmail);
            toast.success(
              data.message ||
                "Registration successful! Please check your email to verify your account."
            );
          } else {
            toast.success("User registered successfully!");
            setTimeout(() => {
              navigate("/dashboard");
            }, 2000);
          }

          setFormData({
            username: "",
            email: "",
            password: "",
            password_confirm: "",
            first_name: "",
            last_name: "",
            contact_number: "",
            organization: "",
            account_type: "",
            gender: "",
            age: "",
            education: "",
          });
          setSelectedOption(null);
          setErrors({});
        } else {
          const errorData = await response.json();
          const errorMessages = Object.values(errorData).flat().join(", ");
          toast.error(
            errorMessages || "Registration failed. Please try again."
          );
        }
      } catch (error) {
        console.error("Error during registration:", error);
        toast.error("An error occurred. Please try again later.");
      }
    }
  };

  const handleResendVerification = async () => {
    if (!verificationEmail || resending || resendCooldown > 0) return;
    setResending(true);
    try {
      const response = await fetch(
        `${apiBaseUrl}/api/v1/auth/resend-verification/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
          },
          body: JSON.stringify({ email: verificationEmail }),
        }
      );
      if (response.ok) {
        toast.success("Verification email resent! Please check your inbox.");
        setResendCooldown(60);
      } else {
        toast.error("Could not resend verification email. Please try again.");
      }
    } catch (error) {
      console.error("Error resending verification email:", error);
      toast.error("An error occurred. Please try again later.");
    } finally {
      setResending(false);
    }
  };

  const handleloginRedirect = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="flex flex-col md:flex-row w-full max-w-5xl bg-white rounded-3xl shadow-xl ring-1 ring-gray-200/80">
        {/* Left Green Brand Sidebar */}
        <div className="relative md:w-1/4 overflow-hidden rounded-t-3xl md:rounded-tr-none md:rounded-l-3xl bg-gradient-to-br from-[#0d352c] via-[#144a3d] to-[#0a2620] text-white p-7 flex flex-col justify-between gap-10">
          {/* Subtle topographic contour backdrop */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.09]"
            viewBox="0 0 400 800"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
          >
            <path
              d="M-60 160 C80 90, 180 230, 320 160 S440 80, 480 150"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M-60 280 C90 200, 190 350, 340 270 S440 190, 480 260"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M-60 420 C100 340, 200 490, 350 400 S440 330, 480 410"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M-60 570 C110 490, 210 640, 360 550 S450 480, 480 560"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <circle cx="320" cy="120" r="110" stroke="currentColor" strokeWidth="1" />
          </svg>
          <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-teal-300/10 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-1 shadow-md shrink-0">
              <img
                src={logo}
                alt="CoRE Stack"
                className="h-full w-full rounded-lg object-contain"
              />
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight text-white">
                CoRE Stack
              </span>
              <p className="text-xs text-emerald-200/80">Dashboard</p>
            </div>
          </div>

          <div className="relative z-10">
            <h1 className="text-2xl font-semibold tracking-tight leading-tight mb-2.5 text-white">
              Create your account
            </h1>
            <p className="text-sm text-emerald-100/75 leading-relaxed">
              Register to explore and manage your landscape on the dashboard.
            </p>
          </div>

          <p className="relative z-10 text-sm text-emerald-100/80">
            Already have an account?{" "}
            <button
              type="button"
              onClick={handleloginRedirect}
              className="text-white font-semibold hover:underline"
            >
              Login here
            </button>
          </p>
        </div>

        {/* FORM OR EMAIL VERIFICATION CONFIRMATION */}
        {verificationEmail ? (
          <div className="flex-1 p-8 md:p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5">
              <Mail className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Check your email
            </h2>
            <p className="text-gray-600 max-w-md mb-2">
              We&apos;ve sent a verification link to{" "}
              <span className="font-semibold text-gray-900">
                {verificationEmail}
              </span>
              .
            </p>
            <p className="text-sm text-gray-500 max-w-md mb-8">
              Please click the link in your inbox to verify your email address
              before logging in.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending || resendCooldown > 0}
                className="px-6 h-11 rounded-lg border border-emerald-700 text-emerald-700 font-semibold hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <RefreshCw
                  className={`w-4 h-4 ${resending ? "animate-spin" : ""}`}
                />
                {resendCooldown > 0
                  ? `Resend in ${resendCooldown}s`
                  : resending
                  ? "Sending..."
                  : "Resend Verification Email"}
              </button>
              <button
                type="button"
                onClick={handleloginRedirect}
                className="px-8 h-11 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-800 transition-colors shadow-sm"
              >
                Go to Login
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="flex-1 p-8 md:p-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-7">
            User Registration
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
            {/* First name */}
            <div>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">
                  First name <b className="text-red-600">*</b>
                </span>
                <input
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent px-0.5 text-[15px] text-gray-900 placeholder-gray-500 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                  placeholder="Enter first name"
                />
              </label>
              {errors.first_name && (
                <p className="text-red-500 text-sm mt-1">{errors.first_name}</p>
              )}
            </div>

            {/* Last name */}
            <div>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">
                  Last name <b className="text-red-600">*</b>
                </span>
                <input
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent px-0.5 text-[15px] text-gray-900 placeholder-gray-500 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                  placeholder="Enter last name"
                />
              </label>
              {errors.last_name && (
                <p className="text-red-500 text-sm mt-1">{errors.last_name}</p>
              )}
            </div>

            {/* Username */}
            <div className="md:col-span-2">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">
                  Username <b className="text-red-600">*</b>
                </span>
                <input
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  onBlur={handleUsernameBlur}
                  className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent px-0.5 text-[15px] text-gray-900 placeholder-gray-500 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                  placeholder="Email, phone number or any username"
                />
              </label>
              {errors.username && (
                <p className="text-red-500 text-sm mt-1">{errors.username}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">
                  Email <span className="text-red-500">*</span>
                </span>
                <input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="off"
                  className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent px-0.5 text-[15px] text-gray-900 placeholder-gray-500 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                  placeholder="name@example.com"
                />
              </label>
              {errors.email && (
                <p className="text-red-500 text-sm mt-1">{errors.email}</p>
              )}
            </div>

            {/* Contact number */}
            <div>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">
                  Contact number
                </span>
                <input
                  name="contact_number"
                  value={formData.contact_number || ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (/^\d{0,10}$/.test(value)) {
                      setFormData({ ...formData, contact_number: value });
                    }
                  }}
                  className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent px-0.5 text-[15px] text-gray-900 placeholder-gray-500 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                  placeholder="10-digit number"
                />
              </label>
              {formData.contact_number?.length > 0 &&
                formData.contact_number.length !== 10 && (
                  <p className="text-red-500 text-sm mt-1">
                    Incorrect number. Must be 10 digits.
                  </p>
                )}
            </div>

            {/* Gender */}
            <div>
              <span className="block text-xs font-semibold text-gray-600 mb-1">
                Gender <b className="text-red-600">*</b>
              </span>
              <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                {[
                  { v: "M", l: "Male" },
                  { v: "F", l: "Female" },
                  { v: "O", l: "Other" },
                ].map((g) => (
                  <label key={g.v} className="flex-1 relative">
                    <input
                      type="radio"
                      name="gender"
                      value={g.v}
                      checked={formData.gender === g.v}
                      onChange={handleChange}
                      className="peer sr-only"
                    />
                    <div className="h-9 flex items-center justify-center rounded-md text-sm font-medium text-gray-600 cursor-pointer peer-checked:bg-white peer-checked:text-emerald-700 peer-checked:font-semibold peer-checked:shadow peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500">
                      {g.l}
                    </div>
                  </label>
                ))}
              </div>
              {errors.gender && (
                <p className="text-red-500 text-sm mt-1">{errors.gender}</p>
              )}
            </div>

            {/* Account type */}
            <div>
              <span className="block text-xs font-semibold text-gray-600 mb-1">
                Account type <b className="text-red-600">*</b>
              </span>
              <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                {[
                  { v: "individual", l: "Individual" },
                  { v: "org", l: "Organization" },
                ].map((t) => (
                  <label key={t.v} className="flex-1 relative">
                    <input
                      type="radio"
                      name="account_type"
                      value={t.v}
                      checked={formData.account_type === t.v}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFormData({
                          ...formData,
                          account_type: value,
                          organization:
                            value === "individual" ? "" : formData.organization,
                        });
                        if (value === "individual") {
                          setSelectedOption(null);
                        }
                      }}
                      className="peer sr-only"
                    />
                    <div className="h-9 flex items-center justify-center rounded-md text-sm font-medium text-gray-600 cursor-pointer peer-checked:bg-white peer-checked:text-emerald-700 peer-checked:font-semibold peer-checked:shadow peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500">
                      {t.l}
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Age */}
            <div>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">
                  Age <b className="text-red-600">*</b>
                </span>
                <input
                  name="age"
                  type="number"
                  min="1"
                  max="100"
                  value={formData.age}
                  onChange={(e) => {
                    const value = e.target.value;

                    setFormData({
                      ...formData,
                      age: value,
                    });

                    if (value && !/^\d+$/.test(value)) {
                      setErrors((prev) => ({
                        ...prev,
                        age: "Only numbers are allowed",
                      }));
                    } else {
                      setErrors((prev) => ({
                        ...prev,
                        age: "",
                      }));
                    }
                  }}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent px-0.5 text-[15px] text-gray-900 placeholder-gray-500 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                  placeholder="Your age"
                />
              </label>
              {errors.age && (
                <p className="text-red-500 text-sm mt-1">{errors.age}</p>
              )}
            </div>

            {/* Education */}
            <div>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">
                  Education <b className="text-red-600">*</b>
                </span>
                <select
                  name="education"
                  value={formData.education}
                  onChange={handleChange}
                  className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent px-0.5 text-[15px] text-gray-900 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                >
                  <option value="">Select Education Qualification</option>
                  <option value="No Formal Education">No Formal Education</option>
                  <option value="Primary">Primary (Class 1-5)</option>
                  <option value="Middle">Middle (Class 6-8)</option>
                  <option value="Secondary">Secondary (Class 9-10)</option>
                  <option value="Higher Secondary">Higher Secondary (Class 11-12)</option>
                  <option value="ITI">ITI / Vocational Training</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Graduate">Graduate</option>
                  <option value="Post Graduate">Post Graduate</option>
                  <option value="Doctorate">Doctorate / PhD</option>
                </select>
              </label>
              {errors.education && (
                <p className="text-red-500 text-sm mt-1">{errors.education}</p>
              )}
            </div>

            {/* Organization */}
            <div className="md:col-span-2">
              <span className="block text-xs font-semibold text-gray-600 mb-1">
                Organization
              </span>
              <AsyncSelect
                loadOptions={loadOrganization}
                defaultOptions
                isDisabled={formData.account_type === "individual"}
                value={
                  formData.account_type === "individual" ? null : selectedOption
                }
                onChange={(selected) => {
                  setSelectedOption(selected);
                  setFormData({
                    ...formData,
                    organization:
                      selected?.value === "other_org"
                        ? ""
                        : selected?.value || "",
                  });
                }}
                placeholder={
                  <div className="flex items-center gap-1">
                    Select or search for an Organisation
                    {formData.account_type !== "individual" && (
                      <span className="text-red-500">*</span>
                    )}
                  </div>
                }
                classNamePrefix="react-select"
                styles={{
                  control: (provided, state) => ({
                    ...provided,
                    minHeight: "40px",
                    height: "40px",
                    border: 0,
                    borderBottom: state.isFocused
                      ? "2px solid #059669"
                      : "2px solid #D1D5DB",
                    borderRadius: 0,
                    boxShadow: "none",
                    backgroundColor:
                      formData.account_type === "individual"
                        ? "#f3f4f6"
                        : "transparent",
                    cursor:
                      formData.account_type === "individual"
                        ? "not-allowed"
                        : "default",
                  }),
                  placeholder: (provided) => ({
                    ...provided,
                    color: "#6B7280",
                    fontSize: "15px",
                  }),
                  valueContainer: (provided) => ({
                    ...provided,
                    padding: "0 2px",
                  }),
                  indicatorSeparator: () => ({ display: "none" }),
                }}
                theme={(theme) => ({
                  ...theme,
                  colors: {
                    ...theme.colors,
                    primary25: "#ecfdf5",
                    primary: "#047857",
                  },
                })}
              />
            </div>

            {selectedOption?.value === "other_org" && (
              <div className="md:col-span-2">
                <input
                  type="text"
                  placeholder="Enter Organization Name"
                  value={formData.organization}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      organization: e.target.value,
                    })
                  }
                  className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent px-0.5 text-[15px] text-gray-900 placeholder-gray-500 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                />
                <p className="mt-2 text-sm text-amber-600">
                  Note: If your organization is not listed, please enter its
                  name here. Our team will review and add it to the
                  organization directory.
                </p>
              </div>
            )}

            {/* Password */}
            <div className="relative">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-600">
                  Password <b className="text-red-600">*</b>
                </span>
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="off"
                  onFocus={() => setShowPasswordRules(true)}
                  onBlur={() => setShowPasswordRules(false)}
                  className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent pl-0.5 pr-8 text-[15px] text-gray-900 placeholder-gray-500 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                  placeholder="Enter password"
                />
              </label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 bottom-2 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>

              {showPasswordRules && (
                <div className="absolute top-full left-0 w-full mt-2 p-2 bg-gray-100 border rounded-lg text-sm text-gray-700 shadow-lg z-10">
                  <p className="font-medium">Password must include:</p>
                  <ul className="list-disc ml-5">
                    {passwordRequirements.map((rule, index) => (
                      <li key={index}>{rule}</li>
                    ))}
                  </ul>
                </div>
              )}
              {errors.password && (
                <p className="text-red-500 text-sm mt-1">{errors.password}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <div className="relative">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-600">
                    Confirm password <b className="text-red-600">*</b>
                  </span>
                  <input
                    name="password_confirm"
                    type={showConfirmPassword ? "text" : "password"}
                    value={formData.password_confirm}
                    onChange={handleChange}
                    className="w-full h-10 border-0 border-b-2 border-gray-300 bg-transparent pl-0.5 pr-8 text-[15px] text-gray-900 placeholder-gray-500 rounded-none focus:outline-none focus:ring-0 focus:border-emerald-600"
                    placeholder="Re-enter password"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-0 bottom-2 text-gray-500 hover:text-gray-700"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
              {errors.password_confirm && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.password_confirm}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-center mt-8">
            <button
              type="submit"
              className="px-10 h-11 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-800 transition-colors shadow-sm flex items-center"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" /> Submit
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};

export default RegistrationForm;
