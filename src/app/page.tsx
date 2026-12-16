import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type Stage = { id: string; name: string; color: string; sort_order: number };
type LeadRow = { id: string; company_name: string; status: string; stage_id: string | null; estimated_value: number | null; currency: string; created_at: string };
type TaskRow = { id: string; title: string; due_at: string | null; priority: string; status: string };
type InvoiceRow = { id: string; total_amount: number; currency: string };
type PaymentRow = { invoice_id: string; amount: number; currency: string; status: string };
type ActivityRow = { id: string; subject: string | null; body: string | null; activity_type: string; occurred_at: string };

function moneyByCurrency(values: Map<string, number>) {
  if (!values.size) return "—";
  return [...values.entries()].map(([currency, amount]) => {
    try { return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount); }
    catch { return `${currency} ${amount.toLocaleString("en-IN")}`; }
  }).join(" · ");
}

function dateLabel(value: string | null) {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) {
    return <AppShell active="/" breadcrumb="Overview"><div className="content"><div className="setup-banner">Supabase configuration is required before live CRM data can be displayed.</div></div></AppShell>;
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;
  if (authError || !userId) redirect("/login");

  const { data: membership } = await supabase.from("workspace_members").select("workspace_id").eq("user_id", userId).limit(1).single();
  if (!membership?.workspace_id) {
    return <AppShell active="/" breadcrumb="Overview"><div className="content"><div className="setup-banner">No workspace is assigned to this account. Contact your workspace administrator.</div></div></AppShell>;
  }
  const workspaceId = membership.workspace_id as string;

  const [stagesResult, leadsResult, accountsResult, projectsResult, tasksResult, invoicesResult, paymentsResult, activitiesResult] = await Promise.all([
    supabase.from("pipeline_stages").select("id,name,color,sort_order").eq("workspace_id", workspaceId).order("sort_order"),
    supabase.from("leads").select("id,company_name,status,stage_id,estimated_value,currency,created_at").eq("workspace_id", workspaceId).order("created_at", { ascending: false }),
    supabase.from("accounts").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("projects").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("tasks").select("id,title,due_at,priority,status").eq("workspace_id", workspaceId).neq("status", "done").neq("status", "cancelled").order("due_at", { ascending: true }).limit(8),
    supabase.from("invoices").select("id,total_amount,currency").eq("workspace_id", workspaceId).neq("status", "void"),
    supabase.from("payments").select("invoice_id,amount,currency,status").eq("workspace_id", workspaceId).eq("status", "confirmed"),
    supabase.from("lead_activities").select("id,subject,body,activity_type,occurred_at").eq("workspace_id", workspaceId).order("occurred_at", { ascending: false }).limit(6),
  ]);

  const stages = (stagesResult.data ?? []) as Stage[];
  const leads = (leadsResult.data ?? []) as LeadRow[];
  const tasks = (tasksResult.data ?? []) as TaskRow[];
  const invoices = (invoicesResult.data ?? []) as InvoiceRow[];
  const payments = (paymentsResult.data ?? []) as PaymentRow[];
  const activities = (activitiesResult.data ?? []) as ActivityRow[];
  const confirmedByInvoice = new Map<string, number>();
  for (const payment of payments) {
    confirmedByInvoice.set(payment.invoice_id, (confirmedByInvoice.get(payment.invoice_id) ?? 0) + Number(payment.amount));
  }
  const received = new Map<string, number>();
  for (const payment of payments) received.set(payment.currency, (received.get(payment.currency) ?? 0) + Number(payment.amount));
  const outstanding = new Map<string, number>();
  for (const invoice of invoices) {
    const balance = Math.max(0, Number(invoice.total_amount) - (confirmedByInvoice.get(invoice.id) ?? 0));
    outstanding.set(invoice.currency, (outstanding.get(invoice.currency) ?? 0) + balance);
  }
  const openLeads = leads.filter((lead) => lead.status === "open");
  const overdueTasks = tasks.filter((task) => task.due_at && new Date(task.due_at).getTime() < Date.now());
  const pipelineCounts = new Map<string, number>();
  for (const lead of leads) if (lead.stage_id) pipelineCounts.set(lead.stage_id, (pipelineCounts.get(lead.stage_id) ?? 0) + 1);

  return (
    <AppShell active="/" breadcrumb="Overview">
      <div className="content">
        <div className="page-heading">
          <div><div className="eyebrow">Your workspace</div><h1 className="page-title">Business overview</h1><p className="page-subtitle">A live view of your sales pipeline, client work and follow-ups.</p></div>
          <Link href="/workspace/leads" className="primary-button">＋ Add a lead</Link>
        </div>

        <section className="metrics" aria-label="CRM summary">
          <article className="metric-card"><div className="metric-label">Open leads</div><div className="metric-value">{openLeads.length}</div><div className="metric-note">{leads.length} total leads</div></article>
          <article className="metric-card"><div className="metric-label">Accounts</div><div className="metric-value">{accountsResult.count ?? 0}</div><div className="metric-note">Client relationships</div></article>
          <article className="metric-card"><div className="metric-label">Active projects</div><div className="metric-value">{projectsResult.count ?? 0}</div><div className="metric-note">Projects in your workspace</div></article>
          <article className="metric-card"><div className="metric-label">Overdue follow-ups</div><div className="metric-value">{overdueTasks.length}</div><div className="metric-note">{tasks.length} open tasks shown</div></article>
        </section>

        <section className="metrics finance-metrics" aria-label="Finance summary">
          <article className="metric-card"><div className="metric-label">Confirmed payments</div><div className="metric-value finance-value">{moneyByCurrency(received)}</div><div className="metric-note">Confirmed only; currencies kept separate</div></article>
          <article className="metric-card"><div className="metric-label">Outstanding invoices</div><div className="metric-value finance-value">{moneyByCurrency(outstanding)}</div><div className="metric-note">Invoice totals less confirmed payments</div></article>
        </section>

        <div className="dashboard-grid">
          <section className="panel">
            <div className="panel-heading"><div><div className="panel-title">Pipeline overview</div><div className="panel-subtitle">Live leads grouped by stage</div></div><Link href="/workspace/leads" className="small-action">View leads</Link></div>
            {stages.length === 0 ? <div className="empty-state"><strong>No pipeline stages found</strong><p>Configure your pipeline to organise opportunities.</p></div> : <div className="dashboard-list">{stages.map((stage) => {
              const count = pipelineCounts.get(stage.id) ?? 0;
              const percent = leads.length ? Math.round(count / leads.length * 100) : 0;
              return <div className="pipeline-row" key={stage.id}><div className="pipeline-label"><span><i style={{ background: stage.color }} />{stage.name}</span><strong>{count}</strong></div><div className="pipeline-track"><span style={{ width: `${percent}%`, background: stage.color }} /></div></div>;
            })}</div>}
          </section>
          <section className="panel">
            <div className="panel-heading"><div><div className="panel-title">Upcoming tasks</div><div className="panel-subtitle">Your next open follow-ups</div></div><Link href="/workspace/tasks" className="small-action">View tasks</Link></div>
            {tasks.length === 0 ? <div className="empty-state"><strong>You are all caught up</strong><p>New tasks and follow-ups will appear here.</p></div> : <div className="dashboard-list">{tasks.map((task) => <div className="task-preview" key={task.id}><div><strong>{task.title}</strong><span>{dateLabel(task.due_at)}</span></div><em className={task.priority}>{task.priority}</em></div>)}</div>}
          </section>
        </div>

        <section className="panel activity-panel">
          <div className="panel-heading"><div><div className="panel-title">Recent lead activity</div><div className="panel-subtitle">Latest updates recorded in your CRM</div></div><Link href="/workspace/leads" className="small-action">Open pipeline</Link></div>
          {activities.length === 0 ? <div className="empty-state"><strong>No activity recorded yet</strong><p>Lead notes, calls and pipeline changes will appear here.</p></div> : <div className="dashboard-list">{activities.map((activity) => <div className="task-preview" key={activity.id}><div><strong>{activity.subject || activity.activity_type}</strong><span>{activity.body || "Activity recorded"} · {dateLabel(activity.occurred_at)}</span></div></div>)}</div>}
        </section>
      </div>
    </AppShell>
  );
}
