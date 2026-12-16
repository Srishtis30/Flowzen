"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function workspaceContext() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub as string | undefined;
  if (error || !userId) throw new Error("Your session has expired. Sign in again.");
  const { data: member, error: memberError } = await supabase.from("workspace_members").select("workspace_id").eq("user_id", userId).limit(1).single();
  if (memberError || !member) throw new Error("No workspace is assigned to this account.");
  return { supabase, userId, workspaceId: member.workspace_id as string };
}

function value(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

export async function createAccount(formData: FormData) {
  const companyName = value(formData, "company_name");
  if (!companyName || companyName.length > 180) throw new Error("Enter a company name (maximum 180 characters).");
  const { supabase, userId, workspaceId } = await workspaceContext();
  const { error } = await supabase.from("accounts").insert({
    workspace_id: workspaceId,
    company_name: companyName,
    website: value(formData, "website") || null,
    industry: value(formData, "industry") || null,
    email: value(formData, "email") || null,
    phone: value(formData, "phone") || null,
    city: value(formData, "city") || null,
    state: value(formData, "state") || null,
    country: value(formData, "country") || null,
    address: value(formData, "address") || null,
    tax_id: value(formData, "tax_id") || null,
    notes: value(formData, "notes") || null,
    created_by: userId,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/workspace/accounts");
  revalidatePath("/");
}

export async function createContact(formData: FormData) {
  const accountId = value(formData, "account_id");
  const fullName = value(formData, "full_name");
  const email = value(formData, "email");
  if (!accountId || !fullName || fullName.length > 160) throw new Error("Select an account and enter a contact name.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid contact email.");
  const { supabase, userId, workspaceId } = await workspaceContext();
  const { data: account, error: accountError } = await supabase.from("accounts").select("id").eq("id", accountId).eq("workspace_id", workspaceId).single();
  if (accountError || !account) throw new Error("The selected account is not available in this workspace.");
  const { error } = await supabase.from("contacts").insert({
    workspace_id: workspaceId,
    account_id: accountId,
    full_name: fullName,
    job_title: value(formData, "job_title") || null,
    email: email || null,
    phone: value(formData, "phone") || null,
    is_primary: formData.get("is_primary") === "on",
    notes: value(formData, "notes") || null,
    created_by: userId,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/workspace/accounts");
}
