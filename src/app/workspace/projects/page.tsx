import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { createProject } from "./actions";
type Account = { id: string; company_name: string };
type Project = { id: string; name: string; description: string | null; status: string; start_date: string | null; due_date: string | null; budget: number | null; currency: string; account_id: string };
export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;
  if (!userId) return <AppShell active="/workspace/projects" breadcrumb="Projects"><div className="content"><div className="setup-banner">Please sign in to view projects.</div></div></AppShell>;
  const { data: member } = await supabase.from("workspace_members").select("workspace_id").eq("user_id", userId).limit(1).single();
  const workspaceId = member?.workspace_id as string | undefined;
  let accounts: Account[] = [], projects: Project[] = [], errorMessage = "";
  if (workspaceId) {
    const [a,p] = await Promise.all([
      supabase.from("accounts").select("id,company_name").eq("workspace_id", workspaceId).order("company_name"),
      supabase.from("projects").select("id,name,description,status,start_date,due_date,budget,currency,account_id").eq("workspace_id", workspaceId).order("created_at", {ascending:false}),
    ]);
    accounts = (a.data ?? []) as Account[]; projects = (p.data ?? []) as Project[]; errorMessage = a.error?.message ?? p.error?.message ?? "";
  } else errorMessage = "No workspace is assigned to this account.";
  const accountNames = new Map(accounts.map(a => [a.id,a.company_name]));
  const money = (v:number|null,c:string) => v === null ? "Budget not set" : new Intl.NumberFormat("en-IN",{style:"currency",currency:c,maximumFractionDigits:0}).format(v);
  return <AppShell active="/workspace/projects" breadcrumb="Projects"><div className="content">
    <div className="page-heading"><div><div className="eyebrow">Client delivery</div><h1 className="page-title">Projects</h1><p className="page-subtitle">Track work, timelines and budgets across client accounts.</p></div><div className="lead-count">{projects.length} projects</div></div>
    {errorMessage && <div className="setup-banner" role="alert">{errorMessage}</div>}
    <section className="panel lead-create-panel"><div className="panel-heading"><div><div className="panel-title">Create a project</div><div className="panel-subtitle">Every project must belong to an account.</div></div></div>
      {accounts.length === 0 ? <div className="empty-state"><strong>Create an account first</strong><p>Projects are linked to customer accounts.</p></div> : <form action={createProject} className="lead-form">
        <label>Project name *<input name="name" required maxLength={180}/></label><label>Account *<select name="account_id" required defaultValue=""><option value="" disabled>Select account</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.company_name}</option>)}</select></label>
        <label>Status<select name="status" defaultValue="planning"><option value="planning">Planning</option><option value="active">Active</option><option value="on_hold">On hold</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label>
        <label>Budget<input name="budget" type="number" min="0" step="0.01"/></label><label>Currency<select name="currency" defaultValue="INR"><option>INR</option><option>USD</option><option>AED</option><option>GBP</option><option>EUR</option></select></label>
        <label>Start date<input name="start_date" type="date"/></label><label>Due date<input name="due_date" type="date"/></label>
        <label className="lead-notes">Description<textarea name="description" rows={2} maxLength={4000}/></label><div className="lead-submit"><button className="primary-button" type="submit">＋ Create project</button></div>
      </form>}
    </section>
    <section className="panel lead-table-panel"><div className="panel-heading"><div><div className="panel-title">All projects</div><div className="panel-subtitle">Project status and account ownership.</div></div></div>
      {projects.length===0 ? <div className="empty-state"><strong>No projects yet</strong><p>Projects you create will be listed here.</p></div> : <div className="table-scroll"><table className="lead-table"><thead><tr><th>Project</th><th>Account</th><th>Status</th><th>Timeline</th><th>Budget</th></tr></thead><tbody>{projects.map(p=><tr key={p.id}><td><strong>{p.name}</strong><span>{p.description || "No description"}</span></td><td>{accountNames.get(p.account_id) || "Account"}</td><td><span className="status-pill">{p.status.replace("_"," ")}</span></td><td>{p.start_date || "—"} → {p.due_date || "—"}</td><td>{money(p.budget,p.currency)}</td></tr>)}</tbody></table></div>}
    </section>
  </div></AppShell>;
}
