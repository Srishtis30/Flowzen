import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { createAccount, createContact } from "./actions";

type Account = { id: string; company_name: string; industry: string | null; email: string | null; phone: string | null; website: string | null; city: string | null; country: string | null; created_at: string };
type Contact = { id: string; account_id: string; full_name: string; job_title: string | null; email: string | null; phone: string | null; is_primary: boolean };

export default async function AccountsPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;
  if (!userId) return <AppShell active="/workspace/accounts" breadcrumb="Accounts"><div className="content"><div className="setup-banner">Please sign in to view accounts.</div></div></AppShell>;
  const { data: membership } = await supabase.from("workspace_members").select("workspace_id").eq("user_id", userId).limit(1).single();
  const workspaceId = membership?.workspace_id as string | undefined;
  let accounts: Account[] = [];
  let contacts: Contact[] = [];
  let errorMessage = "";
  if (workspaceId) {
    const [a, c] = await Promise.all([
      supabase.from("accounts").select("id,company_name,industry,email,phone,website,city,country,created_at").eq("workspace_id", workspaceId).order("company_name"),
      supabase.from("contacts").select("id,account_id,full_name,job_title,email,phone,is_primary").eq("workspace_id", workspaceId).order("is_primary", { ascending: false }),
    ]);
    accounts = (a.data ?? []) as Account[];
    contacts = (c.data ?? []) as Contact[];
    errorMessage = a.error?.message ?? c.error?.message ?? "";
  } else errorMessage = "No workspace is assigned to this account.";

  return <AppShell active="/workspace/accounts" breadcrumb="Accounts">
    <div className="content">
      <div className="page-heading"><div><div className="eyebrow">Client relationships</div><h1 className="page-title">Accounts</h1><p className="page-subtitle">Manage customers, company information and key contacts.</p></div><div className="lead-count">{accounts.length} accounts</div></div>
      {errorMessage && <div className="setup-banner" role="alert">{errorMessage}</div>}
      <section className="panel lead-create-panel">
        <div className="panel-heading"><div><div className="panel-title">Add an account</div><div className="panel-subtitle">Create a client or customer company record.</div></div></div>
        <form action={createAccount} className="lead-form">
          <label>Company name *<input name="company_name" required maxLength={180}/></label>
          <label>Industry<input name="industry" maxLength={100}/></label>
          <label>Website<input name="website" type="url" maxLength={300}/></label>
          <label>Company email<input name="email" type="email" maxLength={254}/></label>
          <label>Phone<input name="phone" type="tel" maxLength={40}/></label>
          <label>City<input name="city" maxLength={100}/></label>
          <label>State<input name="state" maxLength={100}/></label>
          <label>Country<input name="country" maxLength={100}/></label>
          <label>Tax ID / GSTIN<input name="tax_id" maxLength={80}/></label>
          <label>Address<input name="address" maxLength={500}/></label>
          <label className="lead-notes">Notes<textarea name="notes" rows={2} maxLength={4000}/></label>
          <div className="lead-submit"><button className="primary-button" type="submit">＋ Add account</button></div>
        </form>
      </section>
      <section className="panel lead-table-panel">
        <div className="panel-heading"><div><div className="panel-title">All accounts</div><div className="panel-subtitle">Account records and their associated contacts.</div></div></div>
        {accounts.length === 0 ? <div className="empty-state"><strong>No accounts yet</strong><p>Accounts created here will appear in your client directory.</p></div> :
          <div className="account-grid">{accounts.map((account) => {
            const related = contacts.filter((contact) => contact.account_id === account.id);
            return <article className="account-card" key={account.id}>
              <div className="account-card-heading"><div><h2>{account.company_name}</h2><p>{[account.industry, account.city, account.country].filter(Boolean).join(" · ") || "Company details not added"}</p></div><span className="contact-count">{related.length} contacts</span></div>
              <div className="account-meta">{account.email || "No email"} · {account.phone || "No phone"}{account.website ? <><br/><a href={account.website} target="_blank" rel="noreferrer">{account.website}</a></> : null}</div>
              {related.length > 0 && <div className="contact-list">{related.map((contact) => <div className="contact-row" key={contact.id}><div><strong>{contact.full_name}{contact.is_primary ? " · Primary" : ""}</strong><span>{[contact.job_title, contact.email, contact.phone].filter(Boolean).join(" · ")}</span></div></div>)}</div>}
              <details className="contact-details"><summary>＋ Add contact</summary><form action={createContact} className="contact-form"><input type="hidden" name="account_id" value={account.id}/><label>Full name *<input name="full_name" required maxLength={160}/></label><label>Job title<input name="job_title" maxLength={120}/></label><label>Email<input name="email" type="email" maxLength={254}/></label><label>Phone<input name="phone" maxLength={40}/></label><label className="checkbox-label"><input type="checkbox" name="is_primary"/> Primary contact</label><button className="primary-button" type="submit">Save contact</button></form></details>
            </article>;
          })}</div>}
      </section>
    </div>
  </AppShell>;
}
