import { AdminShell } from "@/components/layout/admin-shell";
import { AdminRouteGuard } from "@/components/layout/route-guard";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminRouteGuard>
      <AdminShell>{children}</AdminShell>
    </AdminRouteGuard>
  );
}
