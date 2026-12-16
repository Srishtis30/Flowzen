import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { createTask, updateTaskStatus } from "./actions";
type Item={id:string;title:string;description:string|null;status:string;priority:string;due_at:string|null;lead_id:string|null;account_id:string|null;project_id:string|null};
type Option={id:string;label:string};
export default async function TasksPage(){
 const supabase=await createClient();const {data:auth}=await supabase.auth.getClaims();const userId=auth?.claims?.sub as string|undefined;
 if(!userId)return <AppShell active="/workspace/tasks" breadcrumb="Tasks"><div className="content"><div className="setup-banner">Please sign in to view tasks.</div></div></AppShell>;
 const {data:member}=await supabase.from("workspace_members").select("workspace_id").eq("user_id",userId).limit(1).single();const workspaceId=member?.workspace_id as string|undefined;
 let tasks:Item[]=[],leads:Option[]=[],accounts:Option[]=[],projects:Option[]=[],errorMessage="";
 if(workspaceId){const [t,l,a,p]=await Promise.all([
  supabase.from("tasks").select("id,title,description,status,priority,due_at,lead_id,account_id,project_id").eq("workspace_id",workspaceId).order("due_at",{ascending:true}),
  supabase.from("leads").select("id,company_name").eq("workspace_id",workspaceId).order("company_name"),
  supabase.from("accounts").select("id,company_name").eq("workspace_id",workspaceId).order("company_name"),
  supabase.from("projects").select("id,name").eq("workspace_id",workspaceId).order("name")]);
  tasks=(t.data??[]) as Item[];leads=(l.data??[]).map(x=>({id:x.id,label:x.company_name}));accounts=(a.data??[]).map(x=>({id:x.id,label:x.company_name}));projects=(p.data??[]).map(x=>({id:x.id,label:x.name}));errorMessage=t.error?.message??l.error?.message??a.error?.message??p.error?.message??"";
 }else errorMessage="No workspace is assigned to this account.";
 const fmt=(v:string|null)=>v?new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(new Date(v)):"No due date";
 return <AppShell active="/workspace/tasks" breadcrumb="Tasks & Follow-ups"><div className="content">
  <div className="page-heading"><div><div className="eyebrow">Planning & follow-ups</div><h1 className="page-title">Tasks & Follow-ups</h1><p className="page-subtitle">Keep next steps visible and linked to the right business records.</p></div><div className="lead-count">{tasks.filter(t=>t.status!=="done"&&t.status!=="cancelled").length} open tasks</div></div>
  {errorMessage&&<div className="setup-banner" role="alert">{errorMessage}</div>}
  <section className="panel lead-create-panel"><div className="panel-heading"><div><div className="panel-title">Create a task</div><div className="panel-subtitle">Link a task to a lead, account or project if relevant.</div></div></div>
   <form action={createTask} className="lead-form"><label>Task title *<input name="title" required maxLength={180}/></label><label>Priority<select name="priority" defaultValue="medium"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label><label>Due date<input name="due_at" type="datetime-local"/></label>
   <label>Lead<select name="lead_id" defaultValue=""><option value="">Not linked</option>{leads.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label><label>Account<select name="account_id" defaultValue=""><option value="">Not linked</option>{accounts.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label><label>Project<select name="project_id" defaultValue=""><option value="">Not linked</option>{projects.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
   <label className="lead-notes">Description<textarea name="description" rows={2} maxLength={4000}/></label><div className="lead-submit"><button className="primary-button" type="submit">＋ Create task</button></div></form>
  </section>
  <section className="panel lead-table-panel"><div className="panel-heading"><div><div className="panel-title">Task list</div><div className="panel-subtitle">Update task status as work progresses.</div></div></div>
   {tasks.length===0?<div className="empty-state"><strong>No tasks yet</strong><p>Create a follow-up or action item to get started.</p></div>:<div className="table-scroll"><table className="lead-table"><thead><tr><th>Task</th><th>Priority</th><th>Due</th><th>Status</th><th>Update</th></tr></thead><tbody>{tasks.map(t=><tr key={t.id}><td><strong>{t.title}</strong><span>{t.description||"No description"}</span></td><td><span className="status-pill">{t.priority}</span></td><td>{fmt(t.due_at)}</td><td>{t.status.replace("_"," ")}</td><td><form action={updateTaskStatus} className="stage-form"><input type="hidden" name="task_id" value={t.id}/><select name="status" defaultValue={t.status} aria-label={`Status for ${t.title}`}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option><option value="cancelled">Cancelled</option></select><button className="small-action" type="submit">Save</button></form></td></tr>)}</tbody></table></div>}
  </section>
 </div></AppShell>;
}
