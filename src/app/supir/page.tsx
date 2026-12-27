import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { DriverLoginCard } from "@/components/supir/DriverLoginCard";
import { DriverWorkspaceClient } from "@/components/supir/DriverWorkspaceClient";
import { getDriverSession } from "@/lib/auth/driver-session";
import { getDriverWorkspace } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Aplikasi Supir: Lintas Dingin",
  description:
    "Portal mobile supir Lintas Dingin untuk pembaruan tahap perjalanan, pencatatan suhu kabin, dan konfirmasi serah terima.",
};

function SupirSkeleton() {
  return (
    <div className="mx-auto max-w-[580px] space-y-4 px-4 py-8">
      <div className="h-24 animate-pulse rounded-2xl border border-[var(--hairline)] bg-white" />
      <div className="h-44 animate-pulse rounded-2xl bg-[var(--navy)]/15" />
      <div className="h-56 animate-pulse rounded-2xl border border-[var(--hairline)] bg-white" />
    </div>
  );
}

async function DriverGate() {
  await connection();
  const session = await getDriverSession();

  if (!session) {
    return <DriverLoginCard />;
  }

  let workspace = null;
  try {
    workspace = await getDriverWorkspace(session.driverId);
  } catch {
    workspace = null;
  }

  if (!workspace) {
    return <DriverLoginCard />;
  }

  return <DriverWorkspaceClient initialData={workspace} />;
}

export default function SupirPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-stone)] text-[var(--ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[580px] items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[var(--ink)]"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect width="20" height="20" x="2" y="2" rx="3" fill="#0a2239" />
              <path
                d="M7.5 15.5L12 7.5L16.5 15.5"
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="15.5" r="1.4" fill="#38bdf8" />
            </svg>
            <span className="text-[17px] font-semibold tracking-[-0.02em]">
              Lintas Dingin
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>Hub demo</span>
          </Link>
        </div>
      </header>

      <main>
        <Suspense fallback={<SupirSkeleton />}>
          <DriverGate />
        </Suspense>
      </main>
    </div>
  );
}
