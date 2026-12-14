"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Activity } from "lucide-react";
import { authClient } from "../lib/auth-client";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isSignup = mode === "signup";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const result = isSignup
        ? await authClient.signUp.email({
            name: String(data.get("name")),
            email: String(data.get("email")),
            password: String(data.get("password")),
          })
        : await authClient.signIn.email({
            email: String(data.get("email")),
            password: String(data.get("password")),
          });
      if (result.error) {
        setError(
          result.error.message || "Unable to complete that request. Check your details and try again."
        );
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError(
        "The authentication service is unavailable. Please try again shortly.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" href="/">
          <span className="brand-mark">
            <Activity size={21} />
          </span>
          <div>
            <strong>
              lending<span>lab</span>
            </strong>
            <small>LOAN ORIGINATION</small>
          </div>
        </Link>
        <span className="eyebrow">
          {isSignup ? "CREATE A WORKSPACE ACCOUNT" : "WELCOME BACK"}
        </span>
        <h1>{isSignup ? "Join LendingLab" : "Sign in"}</h1>
        <p>
          {isSignup
            ? "Your new account starts with the Applicant role."
            : "Sign in to continue to your loan workspace."}
        </p>
        <form onSubmit={submit} className="auth-fields">
          {isSignup && (
            <label className="field">
              Full name
              <input name="name" required maxLength={100} autoComplete="name" />
            </label>
          )}
          <label className="field">
            Email
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label className="field">
            Password
            <input
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete={isSignup ? "new-password" : "current-password"}
            />
          </label>
          {error && (
            <p className="error-banner" role="alert">
              {error}
            </p>
          )}
          <button className="primary-button" disabled={busy}>
            {busy ? "Please wait…" : isSignup ? "Create account" : "Sign in"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
        <p className="auth-switch">
          {isSignup ? "Already have an account?" : "New to LendingLab?"}{" "}
          <Link href={isSignup ? "/login" : "/signup"}>
            {isSignup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}
