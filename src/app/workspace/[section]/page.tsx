import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const sections: Record<string, { title: string; description: string }> = {
  leads: { title: "Leads", description: "Capture, qualify and move opportunities through your sales pipeline." },
  accounts: { title: "Accounts", description: "Keep company records, contacts and client relationships organised." },
  projects: { title: "Projects", description: "Track delivery and commercial work across your client accounts." },
  tasks: { title: "Tasks & Follow-ups", description: "Plan the next action and keep every important conversation moving." },
  documents: { title: "Documents", description: "Manage client documents and keep important versions together." },
  finance: { title: "Invoices & Payments", description: "Track invoices, payment status and confirmed receipts." },
  reports: { title: "Reports", description: "Understand pipeline performance and business development activity." },
};

export default async function WorkspaceSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const content = sections[section];
  if (!content) notFound();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims) redirect("/login");
  }

  return (
    <AppShell active={`/workspace/${section}`} breadcrumb={content.title}>
      <div className="content">
        <div className="page-heading">
          <div><div className="eyebrow">Workspace module</div><h1 className="page-title">{content.title}</h1><p className="page-subtitle">{content.description}</p></div>
        </div>
        <section className="module-placeholder">
          <div className="empty-icon" style={{ margin: "0 auto 13px" }}>✧</div>
          <strong style={{ fontSize: 13 }}>This module is being built</strong>
          <p style={{ color: "#98a2b3", fontSize: 12, lineHeight: 1.6, maxWidth: 390, margin: "8px auto 0" }}>The {content.title.toLowerCase()} workspace will be implemented in its planned milestone. No sample or placeholder records are shown.</p>
        </section>
      </div>
    </AppShell>
  );
}
