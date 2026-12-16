"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function ctx() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub as string | undefined;
  if (!userId) throw new Error("Please sign in again.");
  const { data: member, error } = await supabase.from("workspace_members").select("workspace_id").eq("user_id", userId).limit(1).single();
  if (error || !member) throw new Error("No workspace is assigned to this account.");
  return { supabase, userId, workspaceId: member.workspace_id as string };
}
const field = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export async function createProject(f: FormData) {
  const name = field(f, "name");
  const accountId = field(f, "account_id");
  const budgetRaw = field(f, "budget");
  const budget = budgetRaw ? Number(budgetRaw) : null;
  if (!name || name.length > 180 || !accountId) throw new Error("Project name and account are required.");
  if (budget !== null && (!Number.isFinite(budget) || budget < 0)) throw new Error("Enter a valid non-negative project budget.");
  const { supabase, userId, workspaceId } = await ctx();
  const { data: account } = await supabase.from("accounts").select("id").eq("id", accountId).eq("workspace_id", workspaceId).maybeSingle();
  if (!account) throw new Error("The selected account is not available in this workspace.");
  const { error } = await supabase.from("projects").insert({
    workspace_id: workspaceId, account_id: accountId, name,
    description: field(f, "description") || null,
    status: field(f, "status") || "planning",
    start_date: field(f, "start_date") || null,
    due_date: field(f, "due_date") || null,
    budget, currency: field(f, "currency") || "INR", created_by: userId,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/workspace/projects");
  revalidatePath("/");
}
