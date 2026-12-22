import { MotionEffects, ScrollProgress } from "@/components/motion";
import { Nav } from "@/components/nav";
import { requireAdmin } from "@/lib/auth";
import { signOut } from "../login/actions";

export default async function AdminLayout({ children }: LayoutProps<"/">) {
  const { email } = await requireAdmin();
  return (
    <>
      <ScrollProgress />
      <MotionEffects />
      <Nav signOut={signOut} email={email} />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">{children}</main>
    </>
  );
}
