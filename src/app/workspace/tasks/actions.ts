"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
async function ctx() {
  const supabase = await createClient(); const {data} = await supabase.auth.getClaims();
  const userId = data?.claims?.sub as string | undefined; if (!userId) throw new Error("Please sign in again.");
  const {data:member,error} = await supabase.from("workspace_members").select("workspace_id").eq("user_id",userId).limit(1).single();
  if(error || !member) throw new Error("No workspace is assigned to this account.");
  return {supabase,userId,workspaceId:member.workspace_id as string};
}
const field=(f:FormData,k:string)=>String(f.get(k)??"").trim();
export async function createTask(f:FormData) {
  const title=field(f,"title"); if(!title || title.length>180) throw new Error("Task title is required (maximum 180 characters).");
  const {supabase,userId,workspaceId}=await ctx();
  const leadId=field(f,"lead_id")||null, accountId=field(f,"account_id")||null, projectId=field(f,"project_id")||null;
  if(leadId){const {data}=await supabase.from("leads").select("id").eq("id",leadId).eq("workspace_id",workspaceId).maybeSingle();if(!data)throw new Error("Selected lead is unavailable.");}
  if(accountId){const {data}=await supabase.from("accounts").select("id").eq("id",accountId).eq("workspace_id",workspaceId).maybeSingle();if(!data)throw new Error("Selected account is unavailable.");}
  if(projectId){const {data}=await supabase.from("projects").select("id").eq("id",projectId).eq("workspace_id",workspaceId).maybeSingle();if(!data)throw new Error("Selected project is unavailable.");}
  const {error}=await supabase.from("tasks").insert({workspace_id:workspaceId,title,description:field(f,"description")||null,status:"todo",priority:field(f,"priority")||"medium",due_at:field(f,"due_at")||null,lead_id:leadId,account_id:accountId,project_id:projectId,created_by:userId});
  if(error)throw new Error(error.message); revalidatePath("/workspace/tasks");revalidatePath("/");
}
export async function updateTaskStatus(f:FormData) {
  const id=field(f,"task_id"), status=field(f,"status");
  if(!id || !["todo","in_progress","done","cancelled"].includes(status))throw new Error("Invalid task update.");
  const {supabase,workspaceId}=await ctx();
  const {error}=await supabase.from("tasks").update({status,completed_at:status==="done"?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq("id",id).eq("workspace_id",workspaceId);
  if(error)throw new Error(error.message);revalidatePath("/workspace/tasks");revalidatePath("/");
}
