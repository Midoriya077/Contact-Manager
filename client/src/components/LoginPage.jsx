import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../AuthContext";
import { APP_NAME, APP_TAGLINE } from "../config";
import Icon from "../components/Icon";
import CallScene from "../components/CallScene";

const FEATURES = [
  ["users", "Contacts, organised", "Search, filter, tag and export your whole address book."],
  ["phone", "Every interaction logged", "Calls, emails and meetings, each with a follow-up date."],
  ["list", "Lists and bulk import", "Group people together and bring them in from a CSV."],
  ["lock", "Private by design", "Your contacts are visible only to your account."],
];

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-10 w-10" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#1f3d73" />
      <circle cx="13" cy="16" r="6" fill="none" stroke="white" strokeWidth="2" />
      <circle cx="19" cy="16" r="6" fill="none" stroke="#93b4ff" strokeWidth="2" />
    </svg>
  );
}

function Field({ label, error, icon, children }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
      {label}
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name={icon} /></span>
        {children}
      </div>
      {error && <span className="text-xs font-normal text-red-600">{error.message}</span>}
    </label>
  );
}

function Rule({ ok, children }) {
  return (
    <li className={"flex items-center gap-2 text-xs " + (ok ? "text-emerald-700" : "text-slate-400")}>
      <span className={"grid h-4 w-4 place-items-center rounded-full " + (ok ? "bg-emerald-100" : "bg-slate-100")}>
        {ok && <Icon name="check" className="h-2.5 w-2.5" />}
      </span>
      {children}
    </li>
  );
}

export default function LoginPage() {
  const { user, login, register: signUp } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [videoOk, setVideoOk] = useState(true);
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: "", email: "", password: "", confirm: "" } });

  const pw = watch("password") || "";

  if (user) return <Navigate to="/contacts" replace />;

  const switchMode = (next) => { setMode(next); setError(""); setShowPw(false); reset(); };

  const submit = handleSubmit(async (v) => {
    setError("");
    try {
      if (mode === "login") await login(v.email, v.password);
      else await signUp(v.name, v.email, v.password);
      navigate("/contacts", { replace: true });
    } catch (err) {
      setError(err.message);
    }
  });

  const isLogin = mode === "login";

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* ---------- left: animated hero ---------- */}
      <aside className="relative hidden overflow-hidden bg-navy-950 text-white lg:block">
        {/* Optional real video: put any mp4 at client/public/login-bg.mp4 and it plays here. */}
        {!reduceMotion && videoOk && (
          <video
            className="absolute inset-0 h-full w-full object-cover opacity-30"
            src="/login-bg.mp4"
            autoPlay muted loop playsInline
            onError={() => setVideoOk(false)}
            aria-hidden="true"
          />
        )}
        {/* moving colour blobs and a faint grid, so there is life even without a video file */}
        <div className="absolute -left-24 -top-24 h-96 w-96 animate-blob rounded-full bg-blue-600/40 blur-3xl motion-reduce:animate-none" />
        <div className="absolute -bottom-32 right-0 h-[28rem] w-[28rem] animate-blob rounded-full bg-indigo-500/30 blur-3xl motion-reduce:animate-none" style={{ animationDelay: "-6s" }} />
        <div className="absolute left-1/3 top-1/2 h-72 w-72 animate-blob rounded-full bg-sky-400/20 blur-3xl motion-reduce:animate-none" style={{ animationDelay: "-10s" }} />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)", backgroundSize: "44px 44px" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/60 via-transparent to-navy-950/80" />

        <div className="relative flex min-h-screen flex-col justify-between gap-8 p-12">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <div className="text-lg font-semibold leading-tight">{APP_NAME}</div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-blue-200">{APP_TAGLINE}</div>
            </div>
          </div>

          <div className="grid gap-10">
            <div className="animate-rise motion-reduce:animate-none">
              <h1 className="max-w-lg text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
                Every conversation, every follow-up, in one place.
              </h1>
              <p className="mt-3 max-w-md text-blue-100">
                Keep track of the people you work with, what you talked about, and what to do next.
              </p>
            </div>
            <CallScene />
          </div>

          <div>
            <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {FEATURES.map(([icon, title, text]) => (
                <li key={title} className="flex gap-3">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white/10 text-blue-200 ring-1 ring-white/15"><Icon name={icon} className="h-4 w-4" /></span>
                  <div>
                    <div className="text-sm font-semibold">{title}</div>
                    <div className="text-xs leading-5 text-blue-200">{text}</div>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-8 font-mono text-xs text-blue-300">React · Node.js · Express · MongoDB</p>
          </div>
        </div>
      </aside>

      {/* ---------- right: form ---------- */}
      <main className="relative grid place-items-center overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50 p-6">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="relative w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo />
            <div>
              <div className="text-lg font-semibold leading-tight">{APP_NAME}</div>
              <div className="label">{APP_TAGLINE}</div>
            </div>
          </div>

          <div role="tablist" aria-label="Sign in or create an account" className="mb-6 grid grid-cols-2 rounded-lg bg-slate-200/70 p-1 text-sm font-semibold">
            {[["login", "Sign in"], ["register", "Create account"]].map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={mode === key}
                onClick={() => switchMode(key)}
                className={"rounded-md px-3 py-2 transition " + (mode === key ? "bg-white text-navy-900 shadow-sm" : "text-slate-500 hover:text-slate-800")}
              >
                {label}
              </button>
            ))}
          </div>

          <h2 className="text-3xl font-semibold tracking-tight">{isLogin ? "Welcome back" : "Create your account"}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {isLogin ? "Sign in to pick up where you left off." : "Start organising your contacts in under a minute."}
          </p>

          <form onSubmit={submit} className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-xl shadow-slate-200/60 backdrop-blur" noValidate>
            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}

            {!isLogin && (
              <Field label="Full name" icon="user" error={errors.name}>
                <input className="input pl-10" autoComplete="name" placeholder="Your name" {...register("name", { validate: (v) => v.trim() !== "" || "Name is required" })} />
              </Field>
            )}

            <Field label="Email" icon="mail" error={errors.email}>
              <input
                className="input pl-10" type="email" autoComplete="email" placeholder="you@example.com" autoFocus
                {...register("email", { required: "Email is required", pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email address" } })}
              />
            </Field>

            <Field label="Password" icon="lock" error={errors.password}>
              <input
                className="input pl-10 pr-11" type={showPw ? "text" : "password"} autoComplete={isLogin ? "current-password" : "new-password"} placeholder={isLogin ? "Your password" : "At least 8 characters"}
                {...register("password", {
                  required: "Password is required",
                  ...(!isLogin && {
                    minLength: { value: 8, message: "Use at least 8 characters" },
                    validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || "Use at least one letter and one number",
                  }),
                })}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-slate-700"
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                <Icon name={showPw ? "eye-off" : "eye"} />
              </button>
            </Field>

            {!isLogin && (
              <>
                <ul className="grid gap-1.5 rounded-md bg-slate-50 px-3 py-2.5" aria-label="Password requirements">
                  <Rule ok={pw.length >= 8}>At least 8 characters</Rule>
                  <Rule ok={/[A-Za-z]/.test(pw)}>Contains a letter</Rule>
                  <Rule ok={/\d/.test(pw)}>Contains a number</Rule>
                </ul>
                <Field label="Confirm password" icon="lock" error={errors.confirm}>
                  <input
                    className="input pl-10" type={showPw ? "text" : "password"} autoComplete="new-password" placeholder="Repeat your password"
                    {...register("confirm", { validate: (v) => v === getValues("password") || "Passwords do not match" })}
                  />
                </Field>
              </>
            )}

            <button type="submit" disabled={isSubmitting} className="btn btn-primary mt-1 w-full py-2.5">
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" /> Please wait...
                </>
              ) : (
                <>
                  {isLogin ? "Sign in" : "Create account"} <Icon name="arrow-right" />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            {isLogin ? "New to " + APP_NAME + "?" : "Already have an account?"}{" "}
            <button onClick={() => switchMode(isLogin ? "register" : "login")} className="font-semibold text-blue-700 hover:underline">
              {isLogin ? "Create an account" : "Sign in"}
            </button>
          </p>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Icon name="lock" className="h-3.5 w-3.5" /> Secure sign-in. Your contacts stay private to your account.
          </p>
        </div>
      </main>
    </div>
  );
}
