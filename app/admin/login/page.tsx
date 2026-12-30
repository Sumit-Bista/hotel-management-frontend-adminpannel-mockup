"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import {
  getStaffDashboardRoute,
  loginMockStaff,
  STAFF_DESIGNATIONS,
  STAFF_DESIGNATION_LABELS,
  validateStaffLoginInput,
  type StaffDesignation,
} from "@/lib/auth-tokens";
import {
  controlBaseClass,
  FormField,
  primaryButtonClass,
} from "@/components/ui/form-field";

function getSafeAdminRedirect(nextPath: string | null): string {
  if (!nextPath) return "/admin";
  if (nextPath.startsWith("/admin") && !nextPath.startsWith("//") && !nextPath.includes("://")) {
    return nextPath === "/admin/login" ? "/admin" : nextPath;
  }
  return "/admin";
}

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const queryDesignation = searchParams.get("designation");
  const initialDesignation: StaffDesignation = STAFF_DESIGNATIONS.includes(
    queryDesignation as StaffDesignation,
  )
    ? (queryDesignation as StaffDesignation)
    : "admin";

  const [designation, setDesignation] = useState<StaffDesignation>(initialDesignation);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const parsed = validateStaffLoginInput({
      designation,
      email,
      password,
    });
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    setError("");
    setSubmitting(true);

    const user = loginMockStaff(parsed.data.designation, parsed.data.email);
    const destination =
      user.designation === "admin"
        ? getSafeAdminRedirect(nextParam)
        : getStaffDashboardRoute(user.designation);
    router.replace(destination);
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F7F4] px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <div className="rounded-md border border-[#E6E4DF] bg-white px-5 py-4 text-[#18181B]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#0F766E]/10 text-[#0F766E]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold text-[#18181B]">
                Green Haven — Operations
              </p>
              <p className="text-[12px] text-[#6B6A65]">
                Staff &amp; Administrator Portal
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-md border border-[#E6E4DF] bg-white p-5"
          noValidate
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-[18px] font-semibold tracking-tight text-[#18181B]">
                Staff Sign In
              </h1>
              <p className="mt-1 text-[13px] text-[#6B6A65]">
                Sign in with your staff credentials to access the operations dashboard.
              </p>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12.5px] font-medium text-[#B91C1C]"
            >
              {error}
            </div>
          ) : null}

          <FormField label="Designation" htmlFor="admin-login-designation" required>
            <select
              id="admin-login-designation"
              name="designation"
              value={designation}
              onChange={(e) => setDesignation(e.target.value as StaffDesignation)}
              className={`${controlBaseClass} select-chevron`}
              disabled={submitting}
            >
              {STAFF_DESIGNATIONS.map((role) => (
                <option key={role} value={role}>
                  {STAFF_DESIGNATION_LABELS[role]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Staff Email" htmlFor="admin-login-email" required>
            <input
              id="admin-login-email"
              name="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@hotel.com"
              className={controlBaseClass}
              disabled={submitting}
            />
          </FormField>

          <FormField label="Password" htmlFor="admin-login-password" required>
            <div className="relative">
              <input
                id="admin-login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`${controlBaseClass} pr-10`}
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6B6A65] hover:text-[#18181B]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FormField>

          <button
            type="submit"
            disabled={submitting}
            className={`${primaryButtonClass} w-full justify-center gap-2 disabled:opacity-60`}
          >
            <Lock className="h-4 w-4" />
            {submitting ? "Signing in..." : "Sign In to Dashboard"}
          </button>
        </form>

        <div className="flex items-center justify-between rounded-md border border-[#E6E4DF] bg-white px-4 py-3 text-[12.5px] text-[#6B6A65]">
          <span>Looking for the guest portal?</span>
          <Link href="/" className="font-medium text-[#0F766E] hover:underline">
            Guest Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] text-[13px] text-[#6B6A65]">
          Loading...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
