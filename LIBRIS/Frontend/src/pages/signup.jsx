import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";

function Signup() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setError("");

    setFormData((current) => ({
      ...current,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.password
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.post(
        "/api/auth/register",
        {
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data?.token) {
        const {
          token,
          role,
          name,
          assignedLibrary,
          onboardingCompleted,
        } = response.data;

        localStorage.setItem("token", token);
        localStorage.setItem("userRole", role || "student");
        localStorage.setItem("username", name || formData.name.trim());

        if (assignedLibrary) {
          localStorage.setItem("assignedLibrary", assignedLibrary);
        } else {
          localStorage.removeItem("assignedLibrary");
        }

        if (role === "student") {
          navigate(onboardingCompleted ? "/home" : "/onboarding");
        } else if (role === "librarian") {
          navigate("/library-dashboard");
        } else if (role === "admin") {
          navigate("/admin-dashboard");
        } else {
          navigate("/onboarding");
        }
      } else {
        setError(
          response.data?.message ||
            "Account could not be created. Please try again."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to connect to LIBRIS. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = () => {
    setError(
      "Google sign-up will be available once Google authentication is connected."
    );
  };

  return (
    <main className="min-h-screen bg-[#070a12] px-3 py-3 text-white sm:px-5 sm:py-5 lg:px-8 lg:py-8">
      {/* Background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-[32rem] w-[32rem] rounded-full bg-violet-700/20 blur-[120px]" />

        <div className="absolute -bottom-40 -right-32 h-[34rem] w-[34rem] rounded-full bg-blue-700/15 blur-[130px]" />
      </div>

      <section className="relative mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1450px] items-center justify-center sm:min-h-[calc(100vh-2.5rem)] lg:min-h-[calc(100vh-4rem)]">
        <div className="grid w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#11131c] shadow-[0_30px_100px_rgba(0,0,0,0.5)] lg:grid-cols-[1.02fr_0.98fr] lg:rounded-[2.5rem]">

          {/* =====================================================
              LEFT SIDE
          ====================================================== */}

          <section className="relative hidden min-h-[760px] overflow-hidden lg:block">

            {/* Background */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(104,73,190,0.32),transparent_30%),linear-gradient(135deg,#171126_0%,#0b101d_48%,#111b31_100%)]" />

            {/* Decorative circles */}
            <div className="absolute -left-24 -top-28 h-[32rem] w-[32rem] rounded-full border border-violet-400/10" />

            <div className="absolute -left-40 -top-40 h-[40rem] w-[40rem] rounded-full border border-violet-400/[0.07]" />

            <div className="absolute right-[-12%] top-[18%] h-72 w-72 rounded-full bg-violet-500/10 blur-[100px]" />

            {/* Content */}
            <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-12">

              {/* Top */}
              <div className="flex items-center justify-between">

                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="group flex items-center gap-3"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 transition group-hover:bg-white/15">
                    <BookOpen className="h-5 w-5" />
                  </span>

                  <span className="text-xl font-bold tracking-tight">
                    LIBRIS
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold transition hover:bg-white hover:text-black"
                >
                  Log in
                </button>

              </div>

              {/* Main */}
              <div className="max-w-xl">

                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-violet-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Your reading journey
                </div>

                <h1 className="text-5xl font-bold leading-[1.03] tracking-[-0.04em] xl:text-6xl">
                  Build a library
                  <br />
                  <span className="text-white/80">
                    that understands you.
                  </span>
                </h1>

                <p className="mt-6 max-w-md text-lg leading-8 text-slate-300">
                  Create your LIBRIS account and discover a more
                  personalized way to read, learn, and explore.
                </p>

                <div className="mt-8 h-px w-12 bg-white/50" />

                {/* Benefits */}
                <div className="mt-7 space-y-4">

                  <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/15 p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10">
                      <Sparkles className="h-5 w-5 text-violet-300" />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-white">
                        Personalized discovery
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-400">
                        LIBRIS learns what you care about and helps you
                        find resources that fit.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/15 p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10">
                      <BookOpen className="h-5 w-5 text-blue-300" />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-white">
                        Read with purpose
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-400">
                        Turn the resources you discover into meaningful
                        reading and learning.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/15 p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pink-500/10">
                      <ShieldCheck className="h-5 w-5 text-pink-300" />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-white">
                        One connected journey
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-400">
                        Your reading, learning goals, and progress come
                        together in one place.
                      </p>
                    </div>
                  </div>

                </div>
              </div>

              {/* Bottom */}
              <div>
                <p className="max-w-md text-sm italic leading-6 text-slate-300">
                  “Every great learning journey begins with curiosity.”
                </p>

                <div className="mt-4 h-px w-10 bg-white/30" />
              </div>

            </div>
          </section>

          {/* =====================================================
              RIGHT SIDE
          ====================================================== */}

          <section className="relative flex min-h-[760px] items-center bg-[#fbfbfc] px-6 py-10 text-slate-950 sm:px-10 lg:px-14 xl:px-20">

            <div className="relative z-10 mx-auto w-full max-w-[470px]">

              {/* Mobile brand */}
              <div className="mb-8 flex items-center justify-between lg:hidden">

                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="flex items-center gap-2.5"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-white">
                    <BookOpen className="h-5 w-5" />
                  </span>

                  <span className="text-xl font-bold">
                    LIBRIS
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="text-sm font-semibold text-violet-600"
                >
                  Log in
                </button>

              </div>

              {/* Header */}
              <div className="text-center">

                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg">
                  <BookOpen className="h-7 w-7" />
                </div>

                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-600">
                  Start your journey
                </p>

                <h2 className="mt-3 text-4xl font-bold tracking-[-0.035em] sm:text-5xl">
                  Create account
                </h2>

                <p className="mt-3 text-base text-slate-500">
                  Your personalized reading journey starts here.
                </p>

              </div>

              {/* Error */}
              {error && (
                <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-6 text-red-600">
                  {error}
                </div>
              )}

              {/* Form */}
              <form
                onSubmit={handleSubmit}
                className="mt-7 space-y-4"
              >

                {/* Name */}
                <div>

                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Full name
                  </label>

                  <div className="relative">

                    <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                    <input
                      id="name"
                      type="text"
                      name="name"
                      autoComplete="name"
                      placeholder="Enter your name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-4 text-[15px] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                    />

                  </div>
                </div>

                {/* Email */}
                <div>

                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Email address
                  </label>

                  <div className="relative">

                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                    <input
                      id="email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-4 text-[15px] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                    />

                  </div>
                </div>

                {/* Password */}
                <div>

                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Password
                  </label>

                  <div className="relative">

                    <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="new-password"
                      placeholder="Create a password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-12 text-[15px] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((current) => !current)
                      }
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>

                  </div>
                </div>

                {/* Confirm password */}
                <div>

                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-sm font-semibold text-slate-800"
                  >
                    Confirm password
                  </label>

                  <div className="relative">

                    <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                    <input
                      id="confirmPassword"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      name="confirmPassword"
                      autoComplete="new-password"
                      placeholder="Confirm your password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                      className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-12 text-[15px] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(
                          (current) => !current
                        )
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>

                  </div>
                </div>

                {/* Terms */}
                <p className="pt-1 text-xs leading-5 text-slate-400">
                  By creating an account, you agree to use LIBRIS
                  responsibly and understand that your profile will
                  help personalize your reading experience.
                </p>

                {/* Create account */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group mt-1 flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-slate-950 px-5 text-[15px] font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading
                    ? "Creating your account..."
                    : "Create account"}

                  {!isLoading && (
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  )}
                </button>

              </form>

              {/* Divider */}
              <div className="my-6 flex items-center gap-4">

                <div className="h-px flex-1 bg-slate-200" />

                <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  or
                </span>

                <div className="h-px flex-1 bg-slate-200" />

              </div>

              {/* Google */}
              <button
                type="button"
                onClick={handleGoogleSignup}
                className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-[15px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <span className="text-lg font-bold text-[#4285F4]">
                  G
                </span>

                Continue with Google
              </button>

              {/* Login */}
              <p className="mt-6 text-center text-sm text-slate-500">

                Already have an account?{" "}

                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="font-bold text-violet-600 transition hover:text-violet-800"
                >
                  Log in
                </button>

              </p>

              {/* Footer */}
              <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-400">

                <ShieldCheck className="h-4 w-4" />

                <span>
                  Your reading journey stays yours.
                </span>

              </div>

            </div>
          </section>

        </div>
      </section>
    </main>
  );
}

export default Signup;