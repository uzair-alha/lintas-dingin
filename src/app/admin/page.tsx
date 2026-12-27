import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { PortalNavbar } from "@/components/PortalNavbar";
import { AdminLoginCard } from "@/components/admin/AdminLoginCard";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { AdminLogoutButton } from "@/components/admin/AdminLogoutButton";
import {
  isAdminAuthenticated,
  shouldShowDemoPinHint,
} from "@/lib/auth/admin-session";
import { getAdminDashboardData } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Panel Operasional: Lintas Dingin",
  description:
    "Panel admin internal Lintas Dingin untuk peninjauan permintaan penawaran, penugasan armada dan supir, pembaruan tahap pengiriman, dan pencatatan suhu kabin.",
};

function AdminLoadingSkeleton() {
  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 md:px-10">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-xl border border-[var(--hairline)] bg-white p-5"
          >
            <div className="h-3 w-24 rounded bg-[var(--bg-stone)]" />
            <div className="mt-4 h-7 w-14 rounded bg-[var(--bg-stone)]" />
          </div>
        ))}
      </div>
      <div className="mt-6 h-96 animate-pulse rounded-xl border border-[var(--hairline)] bg-white p-6">
        <div className="h-4 w-48 rounded bg-[var(--bg-stone)]" />
        <div className="mt-6 space-y-3">
          <div className="h-12 rounded-lg bg-[var(--bg-stone)]" />
          <div className="h-12 rounded-lg bg-[var(--bg-stone)]" />
          <div className="h-12 rounded-lg bg-[var(--bg-stone)]" />
        </div>
      </div>
    </div>
  );
}

async function AdminGate() {
  await connection();
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    const showDemoHint = shouldShowDemoPinHint();
    return (
      <>
        <PortalNavbar activePath="/admin" />
        <main>
          <AdminLoginCard showDemoHint={showDemoHint} />
        </main>
      </>
    );
  }

  const dashboardData = await getAdminDashboardData();
  return (
    <>
      <PortalNavbar activePath="/admin" rightSlot={<AdminLogoutButton />} />
      <main>
        <AdminDashboardClient initialData={dashboardData} />
      </main>
    </>
  );
}

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-stone)] text-[var(--ink)]">
      <Suspense
        fallback={
          <>
            <PortalNavbar activePath="/admin" />
            <main>
              <AdminLoadingSkeleton />
            </main>
          </>
        }
      >
        <AdminGate />
      </Suspense>
    </div>
  );
}
