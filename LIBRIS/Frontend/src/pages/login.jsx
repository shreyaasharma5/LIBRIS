import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import GoogleAuthButton from "../components/GoogleAuthButton";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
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
    setIsLoading(true);

    try {
      const response = await api.post("/api/auth/login", formData, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.data?.token) {
        const {
          token,
          role,
          name,
          assignedLibrary,
          onboardingCompleted,
        } = response.data;

        localStorage.setItem("token", token);
        localStorage.setItem("userRole", role);
        localStorage.setItem("username", name || "");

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
          setError("Invalid account role. Please contact support.");
        }
      } else {
        setError(response.data?.message || "Unable to log in.");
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

  const handleForgotPassword = () => {
    setError("Password recovery is not connected yet.");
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

          <section className="relative hidden min-h-[720px] overflow-hidden lg:block">

            {/* Background */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(104,73,190,0.32),transparent_30%),linear-gradient(135deg,#171126_0%,#0b101d_48%,#111b31_100%)]" />

            {/* Decorative circles */}
            <div className="absolute -left-24 -top-28 h-[32rem] w-[32rem] rounded-full border border-violet-400/10" />

            <div className="absolute -left-40 -top-40 h-[40rem] w-[40rem] rounded-full border border-violet-400/[0.07]" />

            {/* Content */}
            <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-12">

              {/* Top navigation */}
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
                  onClick={() => navigate("/signup")}
                  className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold transition hover:bg-white hover:text-black"
                >
                  Join LIBRIS
                </button>

              </div>

              {/* Main message */}
              <div className="max-w-xl">

                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-violet-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Intelligent reading
                </div>

                <h1 className="text-5xl font-bold leading-[1.03] tracking-[-0.04em] xl:text-6xl">
                  A more meaningful
                  <br />
                  <span className="text-white/80">
                    reading journey.
                  </span>
                </h1>

                <p className="mt-6 max-w-md text-lg leading-8 text-slate-300">
                  Discover the right resources, understand what fits you,
                  and turn reading into learning with LIBRIS.
                </p>

                <div className="mt-8 h-px w-12 bg-white/50" />

                {/* Feature cards */}
                <div className="mt-7 grid grid-cols-3 gap-4">

                  <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
                    <Sparkles className="mb-3 h-5 w-5 text-violet-300" />

                    <p className="text-sm font-semibold">
                      Personalized
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      Recommendations shaped around you.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
                    <ShieldCheck className="mb-3 h-5 w-5 text-blue-300" />

                    <p className="text-sm font-semibold">
                      Verified access
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      Know exactly how you can access it.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
                    <Target className="mb-3 h-5 w-5 text-pink-300" />

                    <p className="text-sm font-semibold">
                      AI-powered
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      Read, understand and learn smarter.
                    </p>
                  </div>

                </div>
              </div>

              {/* Bottom quote */}
              <div>
                <p className="max-w-md text-sm italic leading-6 text-slate-300">
                  “The right resource at the right moment can change how
                  you learn.”
                </p>

                <div className="mt-4 h-px w-10 bg-white/30" />
              </div>

            </div>
          </section>

          {/* =====================================================
              RIGHT SIDE
          ====================================================== */}

          <section className="relative flex min-h-[720px] items-center bg-[#fbfbfc] px-6 py-10 text-slate-950 sm:px-10 lg:px-14 xl:px-20">

            <div className="relative z-10 mx-auto w-full max-w-[470px]">

              {/* Mobile logo */}
              <div className="mb-10 flex items-center justify-between lg:hidden">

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
                  onClick={() => navigate("/signup")}
                  className="text-sm font-semibold text-violet-600"
                >
                  Join us
                </button>

              </div>

              {/* Header */}
              <div className="text-center">

                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg">
                  <BookOpen className="h-7 w-7" />
                </div>

                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-600">
                  Welcome back
                </p>

                <h2 className="mt-3 text-4xl font-bold tracking-[-0.035em] sm:text-5xl">
                  Welcome back
                </h2>

                <p className="mt-3 text-base text-slate-500">
                  Continue your reading journey.
                </p>

              </div>

              {/* Error */}
              {error && (
                <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-6 text-red-600">
                  {error}
                </div>
              )}

              {/* Login form */}
              <form onSubmit={handleSubmit} className="mt-8 space-y-5">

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

                  <div className="mb-2 flex items-center justify-between">

                    <label
                      htmlFor="password"
                      className="text-sm font-semibold text-slate-800"
                    >
                      Password
                    </label>

                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs font-semibold text-violet-600 hover:text-violet-800"
                    >
                      Forgot password?
                    </button>

                  </div>

                  <div className="relative">

                    <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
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
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>

                  </div>
                </div>

                {/* Login button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-slate-950 px-5 text-[15px] font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? "Signing you in..." : "Login"}

                  {!isLoading && (
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  )}
                </button>

              </form>

              {/* Divider */}
              <div className="my-7 flex items-center gap-4">

                <div className="h-px flex-1 bg-slate-200" />

                <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  or
                </span>

                <div className="h-px flex-1 bg-slate-200" />

              </div>

              {/* Google */}
              <GoogleAuthButton
                mode="login"
                onError={setError}
              />

              {/* Signup */}
              <p className="mt-7 text-center text-sm text-slate-500">

                Don't have an account?{" "}

                <button
                  type="button"
                  onClick={() => navigate("/signup")}
                  className="font-bold text-violet-600 hover:text-violet-800"
                >
                  Sign up
                </button>

              </p>

              {/* Footer */}
              <div className="mt-10 flex items-center justify-center gap-2 text-xs text-slate-400">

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

export default Login;