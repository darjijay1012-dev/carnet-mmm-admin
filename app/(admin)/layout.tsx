import { MustChangePasswordBanner } from "@/components/layout/must-change-password-banner";
import { PermissionGuard } from "@/components/layout/permission-guard";
import { AdminRouteGuard } from "@/components/layout/route-guard";
import { Sidebar } from "@/components/layout/sidebar";
import { TestModeBanner } from "@/components/layout/test-mode";
import { TopBar } from "@/components/layout/top-bar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminRouteGuard>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <TopBar />
          <TestModeBanner />
          <MustChangePasswordBanner />
          <main className="flex-1 overflow-auto bg-background p-6">
            <PermissionGuard>{children}</PermissionGuard>
          </main>
        </div>
      </div>
    </AdminRouteGuard>
  );
}
