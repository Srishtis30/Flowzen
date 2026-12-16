import Link from "next/link";

const navigation = [
  { label: "Overview", href: "/", icon: "⌂" },
  { label: "Leads", href: "/workspace/leads", icon: "◎" },
  { label: "Accounts", href: "/workspace/accounts", icon: "▤" },
  { label: "Projects", href: "/workspace/projects", icon: "◇" },
  { label: "Tasks & Follow-ups", href: "/workspace/tasks", icon: "✓" },
  { label: "Documents", href: "/workspace/documents", icon: "▧" },
  { label: "Invoices & Payments", href: "/workspace/finance", icon: "₹" },
  { label: "Reports", href: "/workspace/reports", icon: "▥" },
];

export function AppShell({
  children,
  active = "/",
  breadcrumb = "Workspace",
}: {
  children: React.ReactNode;
  active?: string;
  breadcrumb?: string;
}) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="Flowzen home">
          <span className="brand-mark">f.</span>
          <span><span className="brand-name">flowzen</span><span className="brand-caption">BUSINESS WORKSPACE</span></span>
        </Link>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className={`nav-link ${active === item.href ? "active" : ""}`}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <strong>Your workspace, in sync.</strong>
            <p>Keep every opportunity, conversation and next step in one organised place.</p>
          </div>
          <div className="profile-row">
            <div className="avatar">F</div>
            <div><div className="profile-name">Workspace owner</div><div className="profile-role">Administrator</div></div>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb"><span className="mobile-menu">☰ &nbsp;</span>Workspace <span style={{ color: "#c5cad3" }}> / </span> {breadcrumb}</div>
          <div className="top-actions">
            <span style={{ color: "#98a2b3", fontSize: 11 }}>Your business, at a glance</span>
            <button className="icon-button" aria-label="Notifications" title="Notifications">♧</button>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
