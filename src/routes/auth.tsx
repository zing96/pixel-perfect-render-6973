import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in — Luna’s Seizure Records" },
    { name: "description", content: "Secure household sign-in for Luna’s private seizure history." },
    { property: "og:title", content: "Sign in — Luna’s Seizure Records" },
    { property: "og:description", content: "Secure access to private pet seizure records." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => { if (data.user) void navigate({ to: "/", replace: true }); });
  }, [navigate]);
  async function social(provider: "google" | "lovable") {
    setBusy(true); setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) { setMessage(result.error.message); return; }
      if (!result.redirected) await navigate({ to: "/", replace: true });
    } catch { setMessage("Sign-in could not be completed. Please try again."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12 text-foreground">
    <ShieldCheck className="mb-5 h-9 w-9 text-primary" aria-hidden />
    <h1 className="text-3xl font-semibold">Luna’s seizure records</h1>
    <p className="mb-8 mt-3 text-muted-foreground">Sign in to your household’s private history.</p>
    <div className="flex gap-2 mb-6">
      <Button variant={!signup ? "default" : "outline"} className="flex-1" onClick={() => { setSignup(false); setMessage(""); }}>Sign in</Button>
      <Button variant={signup ? "default" : "outline"} className="flex-1" onClick={() => { setSignup(true); setMessage(""); }}>Create account</Button>
    </div>
    <form className="space-y-4" onSubmit={async (event) => {
      event.preventDefault(); setBusy(true); setMessage("");
      try {
        const result = signup
          ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth` } })
          : await supabase.auth.signInWithPassword({ email, password });
        if (result.error) { setMessage(result.error.message); return; }
        if (result.data.session) await navigate({ to: "/", replace: true });
        else setMessage("Check your email to confirm your account, then sign in.");
      } catch { setMessage("Sign-in could not be completed. Please try again."); }
      finally { setBusy(false); }
    }}>
      <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" minLength={8} autoComplete={signup ? "new-password" : "current-password"} required value={password} onChange={e => setPassword(e.target.value)} /></div>
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</Button>
    </form>
    <div className="my-6 border-t border-border" />
    <div className="space-y-3">
      <Button variant="outline" className="google-sign-in w-full" disabled={busy} onClick={() => void social("google")}>
        <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        Continue with Google
      </Button>
      <Button variant="outline" className="w-full" disabled={busy} onClick={() => void social("lovable")}><LovableMark className="h-[18px] w-[18px]" />Continue with Lovable</Button>
    </div>
    {message && <p role="status" className="mt-5 text-sm text-foreground">{message}</p>}
  </main>;
}
