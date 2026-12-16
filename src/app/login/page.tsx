"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!configured) {
      setMessage("Supabase setup is not complete. Add the project URL and publishable key to .env.local.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
      else window.location.assign("/");
    } catch {
      setMessage("Unable to sign in right now. Please check your Supabase configuration.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f7f8fa" }}>
      <section style={{ width: "100%", maxWidth: 410, background: "#fff", border: "1px solid #e8ebf0", borderRadius: 16, padding: 34, boxShadow: "0 18px 60px #1822300b" }}>
        <Link href="/" className="brand" style={{ padding: 0, marginBottom: 34 }}>
          <span className="brand-mark">f.</span><span><span className="brand-name">flowzen</span><span className="brand-caption">BUSINESS WORKSPACE</span></span>
        </Link>
        <div className="eyebrow">Welcome back</div>
        <h1 style={{ fontSize: 25, letterSpacing: -0.8, margin: "8px 0" }}>Sign in to Flowzen</h1>
        <p style={{ color: "#667085", fontSize: 12, lineHeight: 1.6, margin: "0 0 25px" }}>Access your business development workspace securely.</p>
        {!configured && <div className="setup-banner">Authentication is not active until Supabase credentials are configured.</div>}
        <form onSubmit={handleSubmit}>
          <label htmlFor="email" style={{ display: "block", fontSize: 12, fontWeight: 650, marginBottom: 7 }}>Email address</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" style={{ width: "100%", padding: "11px 12px", border: "1px solid #dfe3ea", borderRadius: 8, marginBottom: 17, outlineColor: "#5146e5" }} />
          <label htmlFor="password" style={{ display: "block", fontSize: 12, fontWeight: 650, marginBottom: 7 }}>Password</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" style={{ width: "100%", padding: "11px 12px", border: "1px solid #dfe3ea", borderRadius: 8, marginBottom: 18, outlineColor: "#5146e5" }} />
          {message && <p role="alert" style={{ color: "#b42318", fontSize: 12, lineHeight: 1.5 }}>{message}</p>}
          <button type="submit" disabled={busy} className="primary-button" style={{ width: "100%", padding: 12, cursor: busy ? "wait" : "pointer", opacity: busy ? 0.7 : 1 }}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        <p style={{ color: "#98a2b3", fontSize: 10, textAlign: "center", marginTop: 22 }}>Secure authentication powered by Supabase.</p>
      </section>
    </main>
  );
}
