import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/config";
import { AdminApp } from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Admin</h1>
      {isSupabaseConfigured() ? (
        <AdminApp />
      ) : (
        <div className="panel mt-6 p-6 text-[15px]" data-testid="admin-demo">
          <p className="font-semibold">Admin needs Supabase.</p>
          <p className="mt-2 text-muted">
            This copy runs in demo mode on the bundled seed data, so there is nothing to review or edit. Set
            <code className="mx-1 rounded bg-surface-2 px-1.5 py-0.5 text-[13px]">NEXT_PUBLIC_SUPABASE_URL</code>and
            <code className="mx-1 rounded bg-surface-2 px-1.5 py-0.5 text-[13px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>
            and add yourself to the <code className="rounded bg-surface-2 px-1.5 py-0.5 text-[13px]">admins</code> table (see the README).
          </p>
        </div>
      )}
    </div>
  );
}
