import { redirect } from "next/navigation";
import { auth } from "@/infrastructure/auth/next-auth.config";
import { AppRole } from "@/domain/enums";

export default async function HomePage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const roles: AppRole[] = (session.user as any).roles ?? [];

  // Redirigir según el rol principal
  if (roles.includes(AppRole.KITCHEN)) {
    redirect("/kitchen");
  }
  if (roles.includes(AppRole.CASHIER)) {
    redirect("/cashier");
  }
  if (roles.includes(AppRole.WAITER)) {
    redirect("/orders");
  }
  // Admin y default → dashboard
  redirect("/dashboard");
}
