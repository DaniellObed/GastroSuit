import { redirect } from "next/navigation";
import { auth } from "@/infrastructure/auth/next-auth.config";
import Sidebar from "@/components/layout/Sidebar";
import { AppRole } from "@/domain/enums";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const roles: AppRole[] = (session.user as any).roles ?? [];
  const userName = session.user.name ?? "Usuario";

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar userName={userName} roles={roles} />
      <main className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
