import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { convertLead } from "../actions";

type Lead = { id:string; company_name:string; contact_name:string|null; email:string|null; phone:string|null; website:string|null; industry:string|null; source:string|null; notes:string|null; estimated_value:number|null; currency:string; status:string; next_follow_up_at:string|null; created_at:string; converted_account_id:string|null; stage_id:string|null };
type Activity = { id:string; activity_type:string; subject:string|null; body:string|null; occurred_at:string };
export default async function LeadDetailPage({params}:{params:Promise<{id:string}>}) {
 const {id}=await params; const supabase=await createClient(); const {data:auth}=await supabase.auth.getClaims(); const userId=auth?.claims?.sub as string|undefined;
 if(!userId)redirect("/login");
 const {data:member}=await supabase.from("workspace_members").select("workspace_id").eq("user_id",userId).limit(1).single();
 if(!member?.workspace_id)notFound();
 const workspaceId=member.workspace_id as string;
 const [leadResult,activityResult,stageResult]=await Promise.all([
  supabase.from("leads").select("id,company_name,contact_name,email,phone,website,industry,source,notes,estimated_value,currency,status,next_follow_up_at,created_at,converted_account_id,stage_id").eq("id",id).eq("workspace_id",workspaceId).maybeSingle(),
  supabase.from("lead_activities").select("id,activity_type,subject,body,occurred_at").eq("lead_id",id).eq("workspace_id",workspaceId).order("occurred_at",{ascending:false}),
  supabase.from("pipeline_stages").select("name").eq("id",(await supabase.from("leads").select("stage_id").eq("id",id).eq("workspace_id",workspaceId).maybeSingle()).data?.stage_id ?? "").maybeSingle()
 ]);
 if(leadResult.error || !leadResult.data)notFound();
 const lead=leadResult.data as Lead; const activities=(activityResult.data??[]) as Activity[];
 const money=lead.estimated_value===null?"Not set":new Intl.NumberFormat("en-IN",{style:"currency",currency:lead.currency,maximumFractionDigits:2}).format(lead.estimated_value);
 const date=(v:string)=>new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(new Date(v));
 return <AppShell active="/workspace/leads" breadcrumb="Lead profile"><div className="content">
  <div className="page-heading"><div><div className="eyebrow">Lead profile</div><h1 className="page-title">{lead.company_name}</h1><p className="page-subtitle">{lead.contact_name||"No primary contact"} · Added {date(lead.created_at)}</p></div><div className="row-actions"><Link className="small-action" href="/workspace/leads">Back to leads</Link>{lead.converted_account_id?<Link className="primary-button" href="/workspace/accounts">View accounts</Link>:lead.status!=="lost"?<form action={convertLead}><input type="hidden" name="lead_id" value={lead.id}/><button className="primary-button" type="submit">Convert to account</button></form>:null}</div></div>
  <div className="dashboard-grid">
   <section className="panel"><div className="panel-heading"><div><div className="panel-title">Company information</div><div className="panel-subtitle">Lead details and opportunity context</div></div></div>
    <div className="detail-grid"><div><span>Contact</span><strong>{lead.contact_name||"—"}</strong></div><div><span>Email</span><strong>{lead.email||"—"}</strong></div><div><span>Phone</span><strong>{lead.phone||"—"}</strong></div><div><span>Website</span><strong>{lead.website?<a href={lead.website} target="_blank" rel="noreferrer">{lead.website}</a>:"—"}</strong></div><div><span>Industry</span><strong>{lead.industry||"—"}</strong></div><div><span>Source</span><strong>{lead.source||"—"}</strong></div><div><span>Estimated value</span><strong>{money}</strong></div><div><span>Status</span><strong className="status-pill">{lead.status}</strong></div><div><span>Next follow-up</span><strong>{lead.next_follow_up_at?date(lead.next_follow_up_at):"Not scheduled"}</strong></div></div>
    {lead.notes&&<div className="lead-detail-notes"><span>Notes</span><p>{lead.notes}</p></div>}
    {lead.converted_account_id&&<div className="setup-banner">This lead has already been converted. Repeating conversion will return the existing account.</div>}
   </section>
   <section className="panel"><div className="panel-heading"><div><div className="panel-title">Activity timeline</div><div className="panel-subtitle">Recorded updates for this lead</div></div></div>
    {activities.length===0?<div className="empty-state"><strong>No activity yet</strong><p>Lead events will appear here as the record is updated.</p></div>:<div className="dashboard-list">{activities.map(a=><div className="task-preview" key={a.id}><div><strong>{a.subject||a.activity_type}</strong><span>{a.body||"Activity recorded"} · {date(a.occurred_at)}</span></div><em>{a.activity_type.replace("_"," ")}</em></div>)}</div>}
   </section>
  </div>
 </div></AppShell>;
}
