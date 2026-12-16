import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const metrics = ["Active leads", "Open opportunities", "Active projects", "Pending follow-ups"];

export default async function DashboardPage() {
  const configured = isSupabaseConfigured();

  if (configured) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims) redirect("/login");
  }

  return (
    <AppShell active="/" breadcrumb="Overview">
      <div className="content">
        {!configured && (
          <div className="setup-banner" role="status">
            <strong>Setup required:</strong> Add your Supabase project URL and publishable key to the local environment before enabling sign-in and live CRM data. No sample records are being displayed.
          </div>
        )}
        <div className="page-heading">
          <div>
            <div className="eyebrow">Your workspace</div>
            <h1 className="page-title">Good to see you.</h1>
            <p className="page-subtitle">Here’s the current pulse of your business development workspace.</p>
          </div>
          <span className="primary-button" aria-disabled="true" title="Lead creation will be enabled in Milestone 2">＋ &nbsp; Add a lead · Coming next</span>
        </div>

        <section className="metrics" aria-label="CRM summary">
          {metrics.map((metric) => (
            <article className="metric-card" key={metric}>
              <div className="metric-label">{metric}</div>
              <div className="metric-value">—</div>
              <div className="metric-note">Connect your workspace to see live data</div>
            </article>
          ))}
        </section>

        <div className="dashboard-grid">
          <section className="panel">
            <div className="panel-heading">
              <div><div className="panel-title">Pipeline overview</div><div className="panel-subtitle">Opportunities by stage</div></div>
              <span style={{ color: "#98a2b3", fontSize: 11 }}>Live data only</span>
            </div>
            <div className="empty-state">
              <div className="empty-icon">⌁</div>
              <strong>Your pipeline will appear here</strong>
              <p>Once leads are added, you’ll be able to track every opportunity through your sales stages.</p>
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <div><div className="panel-title">Upcoming activity</div><div className="panel-subtitle">Tasks and follow-ups</div></div>
            </div>
            <div className="empty-state">
              <div className="empty-icon">◷</div>
              <strong>No activity yet</strong>
              <p>Follow-ups and reminders will show here when you start working with leads and accounts.</p>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
