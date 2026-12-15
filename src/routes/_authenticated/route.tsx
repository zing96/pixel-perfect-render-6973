import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { SignOutButton } from "@/components/SignOutButton";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    const access = await supabase.from("patients").select("id").limit(1);
    if (access.error) throw new Error("Could not check record access. Please try again.");
    return { hasRecordAccess: (access.data?.length ?? 0) > 0 };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { hasRecordAccess } = Route.useRouteContext();
  if (hasRecordAccess) return <Outlet />;
  return <main className="mx-auto max-w-lg px-6 py-16 text-foreground">
    <div className="flex items-center justify-between gap-4"><h1 className="text-2xl font-semibold">Record access required</h1><SignOutButton /></div>
    <p className="mt-4 text-muted-foreground">This account hasn’t been granted access to Luna’s records. Sign out and use the household owner’s confirmed email.</p>
  </main>;
}
