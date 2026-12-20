import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns a Supabase client for a signed-in admin, or sends the visitor to
 * the login page. Every admin page and action calls this first. The database
 * also enforces admin-only access with row level security, so this is a
 * second line of defence, not the only one.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: admin } = await supabase
    .from("admins")
    .select("user_id, full_name")
    .eq("user_id", userId)
    .maybeSingle();

  if (!admin) redirect("/login?error=not-admin");

  return {
    supabase,
    userId,
    email: (claimsData.claims.email as string | undefined) ?? "",
    name: admin.full_name as string | null,
  };
}
