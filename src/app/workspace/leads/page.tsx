import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { createLead, deleteLead, updateLeadStage, convertLead } from "./actions";

type Stage = { id: string; name: string; color: string; sort_order: number };
type Lead = {
  id: string; company_name: string; contact_name: string | null; email: string | null;
  phone: string | null; source: string | null; estimated_value: number | null;
  currency: string; status: string; created_at: string; next_follow_up_at: string | null;
  stage_id: string | null;
};

function formatMoney(value: number | null, currency: string) {
  if (value === null) return "—";
  try { return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(value); }
  catch { return `${currency} ${value.toLocaleString("en-IN")}`; }
}

export default async function LeadsPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string;
  const { data: membership } = await supabase.from("workspace_members").select("workspace_id").eq("user_id", userId).limit(1).single();
  const workspaceId = membership?.workspace_id as string | undefined;

  let stages: Stage[] = [];
  let leads: Lead[] = [];
  let loadError = "";

  if (workspaceId) {
    const [stageResult, leadResult] = await Promise.all([
      supabase.from("pipeline_stages").select("id,name,color,sort_order").eq("workspace_id", workspaceId).order("sort_order"),
      supabase.from("leads").select("id,company_name,contact_name,email,phone,source,estimated_value,currency,status,created_at,next_follow_up_at,stage_id").eq("workspace_id", workspaceId).order("created_at", { ascending: false }),
    ]);
    stages = (stageResult.data ?? []) as Stage[];
    leads = (leadResult.data ?? []) as Lead[];
    loadError = stageResult.error?.message ?? leadResult.error?.message ?? "";
  } else {
    loadError = "No workspace is connected to this account.";
  }

  const stageById = new Map(stages.map((stage) => [stage.id, stage.name]));
  return (
    <AppShell active="/workspace/leads" breadcrumb="Leads">
      <div className="content">
        <div className="page-heading">
          <div><div className="eyebrow">Sales pipeline</div><h1 className="page-title">Leads</h1><p className="page-subtitle">Capture, qualify and move opportunities through your sales pipeline.</p></div>
          <div className="lead-count">{leads.length} {leads.length === 1 ? "lead" : "leads"}</div>
        </div>

        {loadError && <div className="setup-banner" role="alert">{loadError}</div>}

        <section className="panel lead-create-panel">
          <div className="panel-heading"><div><div className="panel-title">Add a new lead</div><div className="panel-subtitle">Create a company record in your pipeline.</div></div></div>
          <form action={createLead} className="lead-form">
            <label>Company name *<input name="company_name" required maxLength={180} placeholder="e.g. Acme Industries" /></label>
            <label>Contact person<input name="contact_name" maxLength={160} placeholder="Full name" /></label>
            <label>Email<input name="email" type="email" maxLength={254} placeholder="name@company.com" /></label>
            <label>Phone<input name="phone" type="tel" maxLength={40} placeholder="+91…" /></label>
            <label>Website<input name="website" type="url" maxLength={300} placeholder="https://…" /></label>
            <label>Industry<input name="industry" maxLength={100} placeholder="Industry" /></label>
            <label>Lead source<input name="source" maxLength={100} placeholder="Referral, LinkedIn…" /></label>
            <label>Pipeline stage<select name="stage_id" defaultValue={stages[0]?.id ?? ""}><option value="">Unassigned</option>{stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select></label>
            <label>Estimated value<input name="estimated_value" type="number" min="0" step="0.01" placeholder="0.00" /></label>
            <label>Currency<select name="currency" defaultValue="INR"><option value="INR">INR · ₹</option><option value="USD">USD · $</option><option value="AED">AED</option><option value="GBP">GBP · £</option><option value="EUR">EUR · €</option></select></label>
            <label className="lead-notes">Notes<textarea name="notes" rows={2} maxLength={4000} placeholder="Context, requirements and next steps…" /></label>
            <div className="lead-submit"><button type="submit" className="primary-button">＋ Add lead</button></div>
          </form>
        </section>

        <section className="panel lead-table-panel">
          <div className="panel-heading"><div><div className="panel-title">All leads</div><div className="panel-subtitle">Most recently created opportunities first.</div></div></div>
          {leads.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">◎</div><strong>Your pipeline is ready</strong><p>Add your first lead using the form above. Your records will appear here.</p></div>
          ) : (
            <div className="table-scroll"><table className="lead-table"><thead><tr><th>Company / Contact</th><th>Stage</th><th>Source</th><th>Est. value</th><th>Created</th><th>Actions</th></tr></thead><tbody>
              {leads.map((lead) => <tr key={lead.id}>
                <td><strong><a href={`/workspace/leads/${lead.id}`}>{lead.company_name}</a></strong><span>{lead.contact_name || "No contact"}{lead.email ? ` · ${lead.email}` : ""}</span></td>
                <td><form action={updateLeadStage} className="stage-form"><input type="hidden" name="lead_id" value={lead.id} /><select name="stage_id" defaultValue={lead.stage_id ?? ""} aria-label={`Stage for ${lead.company_name}`}><option value="" disabled>Unassigned</option>{stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select><button type="submit" className="small-action">Save</button></form><span className="sr-only">{lead.stage_id ? stageById.get(lead.stage_id) : "Unassigned"}</span></td>
                <td>{lead.source || "—"}</td><td>{formatMoney(lead.estimated_value, lead.currency)}</td><td>{new Date(lead.created_at).toLocaleDateString("en-IN")}</td>
                <td><div className="row-actions">{lead.status !== "converted" && lead.status !== "lost" && <form action={convertLead}><input type="hidden" name="lead_id" value={lead.id}/><button type="submit" className="small-action">Convert</button></form>}<form action={deleteLead}><input type="hidden" name="lead_id" value={lead.id} /><button type="submit" className="delete-action" aria-label={`Delete ${lead.company_name}`}>Delete</button></form></div></td>
              </tr>)}
            </tbody></table></div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
