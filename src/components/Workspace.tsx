"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowDownLeft,
  ArrowRight,
  ChevronRight,
  CircleUser,
  FilePlus2,
  LogOut,
  Play,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { ApplicationInput } from "../domain/models/LoanApplication";
import type { LoanRecord } from "../domain/models/DecisionResult";
import { IntakeForm } from "./IntakeForm";
import { AppSidebar } from "./AppSidebar";
import { authClient } from "../lib/auth-client";
import { FaqAssistant } from "./FaqAssistant";

const canManageDemo = (role: string) =>
  role === "Loan Officer" || role === "Underwriter";

export function Workspace({
  initialRecords,
  role,
  userName,
  storageMode,
}: {
  initialRecords: LoanRecord[];
  role: string;
  userName: string;
  storageMode: "mongo" | "local";
}) {
  const router = useRouter();
  const [records, setRecords] = useState(initialRecords);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const staff = canManageDemo(role);

  const searchParams = useSearchParams();
  const cloneId = searchParams.get("clone");
  const clonedRecord = cloneId
    ? initialRecords.find((record) => record.id === cloneId)
    : undefined;

  async function submit(application?: ApplicationInput) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(application ? { application } : { demo: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Evaluation failed.");
      setRecords((current) => [...data.records, ...current]);
      if (!application) router.push("/applications");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function clearDemoRecords() {
    if (
      !window.confirm(
        "Remove all seeded demo/test records? Real applications will not be deleted.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/applications", { method: "DELETE" });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Unable to clear test records.");
      setRecords((current) => current.filter((record) => !record.isDemo));
      setError(
        `Cleared ${data.removed} demo/test record${data.removed === 1 ? "" : "s"}.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to clear test records.",
      );
    } finally {
      setBusy(false);
    }
  }

  const referredCount = records.filter(
    (record) => record.result.decision === "Refer to Underwriter",
  ).length;

  return (
    <div className="app-shell">
      <AppSidebar
        recordsCount={records.length}
        role={role}
        userName={userName}
        onRunDemo={staff ? () => void submit() : undefined}
        demoBusy={busy}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>New Application</strong>
          </div>
          <div className="top-actions">
            <span
              className="storage-badge"
              title={
                storageMode === "mongo"
                  ? "Application data is connected to MongoDB Atlas."
                  : "Application data is using the local preview store."
              }
            >
              Storage:{" "}
              {storageMode === "mongo" ? "MongoDB Atlas" : "Local Preview Mode"}
            </span>
           
            <Link
              href="/profile"
              className="help-button"
              aria-label="Profile and role"
            >
              <CircleUser size={19} />
            </Link>
            <button
              className="top-avatar"
              onClick={async () => {
                await authClient.signOut();
                router.replace("/login");
                router.refresh();
              }}
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <main className="main-content">
          <div className="page-intro">
            <div>
              <div className="welcome-label">
                <span /> {role.toUpperCase()} WORKSPACE
              </div>
              <h1>Loan origination, simplified.</h1>
              <p>Make informed lending decisions, one application at a time.</p>
            </div>
            {staff && (
              <div className="demo-actions">
                <button
                  className="outline-button"
                  onClick={() => void submit()}
                  disabled={busy}
                >
                  <Play size={15} fill="currentColor" />{" "}
                  {busy ? "Running…" : "Run 3 required demo cases"}
                </button>
                <button
                  className="danger-outline"
                  onClick={() => void clearDemoRecords()}
                  disabled={busy}
                >
                  <Trash2 size={15} /> Clear demo/test records
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="error-banner" role="status">
              {error}
            </div>
          )}

          <div className="overview-strip">
            <div className="overview-item">
              <span className="overview-icon blue">
                <FilePlus2 size={19} />
              </span>
              <div>
                <small>VISIBLE APPLICATIONS</small>
                <strong>{records.length}</strong>
              </div>
            </div>
            <div className="overview-item">
              <span className="overview-icon green">
                <ShieldCheck size={19} />
              </span>
              <div>
                <small>APPROVED</small>
                <strong>
                  {
                    records.filter(
                      (record) => record.result.decision === "Approve",
                    ).length
                  }
                </strong>
              </div>
            </div>
            <div className="overview-item">
              <span className="overview-icon amber">
                <ArrowDownLeft size={19} />
              </span>
              <div>
                <small>REFERRED FOR REVIEW</small>
                <strong>{referredCount}</strong>
              </div>
            </div>
            <div className="overview-hint">
              A clearer path from
              <br />
              <strong>application to answer.</strong>
            </div>
          </div>

          <div className="content-layout">
            <section className="main-card">
              <IntakeForm
  key={clonedRecord ? clonedRecord.id : "blank"}
  onSubmit={submit}
  busy={busy}
  initialApplication={clonedRecord?.application}
/>
            </section>
            <aside className="right-column">
              <div className="side-card">
                <div className="side-title">
                  <span className="side-title-icon">
                    <Activity size={18} />
                  </span>
                  <div>
                    <h3>How it works</h3>
                    <p>Simple, transparent decisions.</p>
                  </div>
                </div>
                <ol className="how-list">
                  <li>
                    <span>1</span>
                    <div>
                      <strong>Enter application details</strong>
                      <p>Preview affordability before the evaluation.</p>
                    </div>
                  </li>
                  <li>
                    <span>2</span>
                    <div>
                      <strong>Run the evaluation</strong>
                      <p>The engine checks rules and product thresholds.</p>
                    </div>
                  </li>
                  <li>
                    <span>3</span>
                    <div>
                      <strong>Review the decision</strong>
                      <p>See the outcome and every rule behind it.</p>
                    </div>
                  </li>
                </ol>
                <Link href="/architecture" className="text-link">
                  Explore the architecture <ArrowRight size={15} />
                </Link>
              </div>
              <div className="note-card">
                <ShieldCheck size={20} />
                <div>
                  <strong>Built for clarity</strong>
                  <p>
                    Every decision comes with a transparent, rule-by-rule audit
                    trail.
                  </p>
                </div>
              </div>
              <p className="privacy-note">
                Demo only. Use fictional applicant details for project
                presentations.
              </p>
            </aside>
          </div>

          <footer className="page-footer">
            <span>© 2026 LendingLab · A loan origination demo</span>
            <span>Role: {role} · Rules are visible for review.</span>
          </footer>
        </main>
        <FaqAssistant />
      </div>
    </div>
  );
}