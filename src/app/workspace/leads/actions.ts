"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function getWorkspaceContext() {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) throw new Error("Your session has expired. Please sign in again.");

  const { data: membership, error } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", userId)
    .limit(1)
    .single();

  if (error || !membership) throw new Error("No workspace is assigned to this user.");
  return { supabase, userId, workspaceId: membership.workspace_id as string };
}

export async function createLead(formData: FormData) {
  const companyName = String(formData.get("company_name") ?? "").trim();
  if (!companyName) throw new Error("Company name is required.");

  const { supabase, userId, workspaceId } = await getWorkspaceContext();
  const stageId = String(formData.get("stage_id") ?? "").trim() || null;
  const estimatedValueRaw = String(formData.get("estimated_value") ?? "").trim();
  const estimatedValue = estimatedValueRaw ? Number(estimatedValueRaw) : null;

  if (estimatedValue !== null && (!Number.isFinite(estimatedValue) || estimatedValue < 0)) {
    throw new Error("Estimated value must be a valid non-negative amount.");
  }

  const { data, error } = await supabase.from("leads").insert({
    workspace_id: workspaceId,
    company_name: companyName,
    contact_name: String(formData.get("contact_name") ?? "").trim() || null,
    email: String(formData.get("email") ?? "").trim() || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
    website: String(formData.get("website") ?? "").trim() || null,
    source: String(formData.get("source") ?? "").trim() || null,
    industry: String(formData.get("industry") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
    stage_id: stageId,
    estimated_value: estimatedValue,
    currency: String(formData.get("currency") ?? "INR").trim().toUpperCase(),
    created_by: userId,
  }).select("id").single();

  if (error) throw new Error(error.message);
  if (data?.id) {
    const { error: activityError } = await supabase.from("lead_activities").insert({
      workspace_id: workspaceId,
      lead_id: data.id,
      activity_type: "system",
      subject: "Lead created",
      body: "Lead added to the sales pipeline.",
      created_by: userId,
    });
    if (activityError) throw new Error(activityError.message);
  }

  revalidatePath("/workspace/leads");
  revalidatePath("/");
}

export async function updateLeadStage(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const stageId = String(formData.get("stage_id") ?? "");
  if (!leadId || !stageId) throw new Error("Lead and stage are required.");

  const { supabase, workspaceId, userId } = await getWorkspaceContext();
  const { error } = await supabase.from("leads")
    .update({ stage_id: stageId, updated_at: new Date().toISOString() })
    .eq("id", leadId).eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);

  await supabase.from("lead_activities").insert({
    workspace_id: workspaceId, lead_id: leadId, activity_type: "stage_change",
    subject: "Pipeline stage updated", body: "Lead moved to a new pipeline stage.", created_by: userId,
  });
  revalidatePath("/workspace/leads");
  revalidatePath("/");
}

export async function deleteLead(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  if (!leadId) throw new Error("Lead ID is required.");
  const { supabase, workspaceId } = await getWorkspaceContext();
  const { error } = await supabase.from("leads").delete().eq("id", leadId).eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
  revalidatePath("/workspace/leads");
  revalidatePath("/");
}

export async function convertLead(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "").trim();
  if (!leadId) throw new Error("Lead ID is required.");
  const { supabase, workspaceId } = await getWorkspaceContext();
  const { data: lead, error: leadError } = await supabase.from("leads").select("id,status").eq("id", leadId).eq("workspace_id", workspaceId).single();
  if (leadError || !lead) throw new Error("Lead was not found in this workspace.");
  if (lead.status === "lost") throw new Error("Lost leads cannot be converted.");
  const { data: accountId, error } = await supabase.rpc("convert_lead_to_account", { target_lead: leadId });
  if (error || !accountId) throw new Error(error?.message ?? "Lead conversion could not be completed.");
  revalidatePath("/workspace/leads");
  revalidatePath("/workspace/accounts");
  revalidatePath("/");
  return accountId;
}
