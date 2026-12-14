"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleUser,
  ClipboardList,
  LogOut,
  Pencil,
  Play,
  Trash2,
  X,
} from "lucide-react";
import type { LoanRecord } from "../domain/models/DecisionResult";
import type { ApplicationInput } from "../domain/models/LoanApplication";
import { PRODUCTS } from "../domain/models/LoanProduct";
import { AppSidebar } from "./AppSidebar";
import { DecisionBadge, DecisionDetails, currency } from "./DecisionDetails";
import { authClient } from "../lib/auth-client";
import { FaqAssistant } from "./FaqAssistant";

const canManageDemo = (role: string) =>
  role === "Loan Officer" || role === "Underwriter";

type ConfirmState =
  | { type: "single"; record: LoanRecord }
  | { type: "demo" }
  | null;

type ToastState = {
  type: "success" | "error";
  message: string;
} | null;

export function ApplicationsView({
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
  const [selected, setSelected] = useState<LoanRecord | null>(null);
  const [editing, setEditing] = useState<LoanRecord | null>(null);
  const [draftApp, setDraftApp] = useState<ApplicationInput | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmState>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [filter, setFilter] = useState("All decisions");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const staff = canManageDemo(role);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!confirmAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) setConfirmAction(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmAction, busy]);

  function startEdit(record: LoanRecord) {
    setError("");
    setEditing(record);
    setDraftApp(structuredClone(record.application));
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editing || !draftApp) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          application: draftApp,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to update application.");
      }

      const updatedRecord: LoanRecord = data.record ?? {
        ...editing,
        application: draftApp,
      };

      setRecords((current) =>
        current.map((item) => (item.id === editing.id ? updatedRecord : item)),
      );
      if (selected?.id === editing.id) {
        setSelected(updatedRecord);
      }
      setEditing(null);
      setDraftApp(null);
      setToast({
        type: "success",
        message: `Updated application for ${updatedRecord.application.fullName}.`,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update application.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function executeDeleteRecord(record: LoanRecord) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/applications?id=${encodeURIComponent(record.id)}`,
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Unable to delete application.");
      }

      setRecords((current) => current.filter((item) => item.id !== record.id));
      if (selected?.id === record.id) setSelected(null);
      if (editing?.id === record.id) {
        setEditing(null);
        setDraftApp(null);
      }
      setConfirmAction(null);
      setToast({
        type: "success",
        message: `Deleted application for ${record.application.fullName}.`,
      });
    } catch (err) {
      setConfirmAction(null);
      setError(
        err instanceof Error ? err.message : "Unable to delete application.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function runDemoCases() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Demo run failed.");
      setRecords((current) => [...data.records, ...current]);
      setToast({
        type: "success",
        message: "Seeded 3 demo loan applications.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo run failed.");
    } finally {
      setBusy(false);
    }
  }

  async function executeClearDemoRecords() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/applications", { method: "DELETE" });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Unable to clear test records.");
      setRecords((current) => current.filter((record) => !record.isDemo));
      setSelected((current) => (current?.isDemo ? null : current));
      setConfirmAction(null);
      setToast({
        type: "success",
        message: `Cleared ${data.removed} demo/test record${data.removed === 1 ? "" : "s"}.`,
      });
    } catch (err) {
      setConfirmAction(null);
      setError(
        err instanceof Error ? err.message : "Unable to clear test records.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function resolveReferral(
    id: string,
    decision: "Approve" | "Decline",
    note: string,
  ) {
    const response = await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, decision, note }),
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.error || "Unable to resolve referral.");
    setRecords((current) =>
      current.map((record) => (record.id === id ? data.record : record)),
    );
    setSelected(data.record);
    setToast({
      type: "success",
      message: `Referral marked as ${decision}.`,
    });
  }

  const filtered = records.filter(
    (record) => filter === "All decisions" || record.result.decision === filter,
  );
  const referredCount = records.filter(
    (record) => record.result.decision === "Refer to Underwriter",
  ).length;

  return (
    <div className="app-shell">
      <AppSidebar
        recordsCount={records.length}
        referredCount={referredCount}
        role={role}
        userName={userName}
        onRunDemo={staff ? () => void runDemoCases() : undefined}
        demoBusy={busy}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>Applications</strong>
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
              <h1>Applications &amp; history</h1>
              <p>Review decisions and explore the full audit trail.</p>
            </div>
          </div>

          {error && (
            <div className="error-banner" role="status">
              {error}
            </div>
          )}

          {editing && draftApp && (
            <section className="main-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="eyebrow">EDIT APPLICATION</span>
                  <h2>{editing.application.fullName}</h2>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Close edit form"
                  onClick={() => {
                    setEditing(null);
                    setDraftApp(null);
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={(e) => void saveEdit(e)} className="space-y-4">
                <div className="fields-grid">
                  <label className="field">
                    Full name
                    <input
                      required
                      value={draftApp.fullName}
                      onChange={(e) =>
                        setDraftApp({ ...draftApp, fullName: e.target.value })
                      }
                    />
                  </label>
                  <label className="field">
                    Product
                    <select
                      value={draftApp.product}
                      onChange={(e) =>
                        setDraftApp({
                          ...draftApp,
                          product: e.target.value as ApplicationInput["product"],
                        })
                      }
                    >
                      <option value="personal">Personal Loan</option>
                      <option value="auto">Auto Loan</option>
                      <option value="home">Home Loan</option>
                    </select>
                  </label>
                  <label className="field">
                    Monthly income
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={draftApp.monthlyIncome}
                      onChange={(e) =>
                        setDraftApp({
                          ...draftApp,
                          monthlyIncome: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="field">
                    Credit score
                    <input
                      required
                      type="number"
                      min="300"
                      max="850"
                      value={draftApp.creditScore}
                      onChange={(e) =>
                        setDraftApp({
                          ...draftApp,
                          creditScore: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="field">
                    Loan amount
                    <input
                      required
                      type="number"
                      min="1"
                      step="0.01"
                      value={draftApp.loanAmount}
                      onChange={(e) =>
                        setDraftApp({
                          ...draftApp,
                          loanAmount: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="field">
                    Tenure (months)
                    <input
                      required
                      type="number"
                      min="1"
                      max="480"
                      value={draftApp.tenureMonths}
                      onChange={(e) =>
                        setDraftApp({
                          ...draftApp,
                          tenureMonths: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="field">
                    Existing monthly debt
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={draftApp.monthlyDebt}
                      onChange={(e) =>
                        setDraftApp({
                          ...draftApp,
                          monthlyDebt: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={busy}
                  >
                    {busy ? "Saving…" : "Save changes"}
                  </button>
                  <button
                    type="button"
                    className="outline-button"
                    disabled={busy}
                    onClick={() => {
                      setEditing(null);
                      setDraftApp(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

          <section className="main-card history-card">
            <div className="section-heading">
              <div>
                <span className="eyebrow">{role.toUpperCase()} VIEW</span>
                <h2>Application history</h2>
                <p>
                  {staff
                    ? "Review shared decisions and open referrals."
                    : "Your evaluated applications, in one place."}
                </p>
              </div>
              <label className="preset-label">
                <span className="sr-only">Filter by decision</span>
                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                >
                  <option>All decisions</option>
                  <option value="Approve">Approved</option>
                  <option value="Refer to Underwriter">Referred</option>
                  <option value="Decline">Declined</option>
                </select>
                <ChevronRight size={15} />
              </label>
            </div>

            {staff && (
              <div className="history-actions">
                <button
                  className="outline-button"
                  onClick={() => void runDemoCases()}
                  disabled={busy}
                >
                  <Play size={15} /> Run 3 required demo cases
                </button>
                <button
                  className="danger-outline"
                  onClick={() => setConfirmAction({ type: "demo" })}
                  disabled={busy}
                >
                  <Trash2 size={15} /> Clear demo/test records
                </button>
              </div>
            )}

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>APPLICANT</th>
                    <th>PRODUCT</th>
                    <th>LOAN AMOUNT</th>
                    <th>DECISION</th>
                    <th>SUBMITTED</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <button
                          className="table-name"
                          onClick={() => setSelected(record)}
                        >
                          {record.application.fullName}
                        </button>
                      </td>
                      <td>{PRODUCTS[record.application.product].label}</td>
                      <td>{currency(record.application.loanAmount)}</td>
                      <td>
                        <DecisionBadge decision={record.result.decision} />
                      </td>
                      <td>
                        {new Date(record.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            className="icon-button"
                            title="Edit application"
                            aria-label={`Edit ${record.application.fullName}`}
                            onClick={() => startEdit(record)}
                            disabled={busy}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            title="Delete application"
                            aria-label={`Delete ${record.application.fullName}`}
                            onClick={() =>
                              setConfirmAction({ type: "single", record })
                            }
                            disabled={busy}
                          >
                            <Trash2 size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            title="View details"
                            aria-label={`View ${record.application.fullName} decision`}
                            onClick={() => setSelected(record)}
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filtered.length === 0 && (
              <div className="empty-state">
                <ClipboardList size={25} />
                <strong>No applications to show</strong>
                <p>
                  {staff
                    ? "Run the demo seeder or evaluate an application."
                    : "Evaluate an application to see it here."}
                </p>
                <Link href="/" className="text-link">
                  Start an application <ArrowRight size={15} />
                </Link>
              </div>
            )}
          </section>

          {selected && (
            <DecisionDetails
              record={selected}
              role={role}
              onResolve={resolveReferral}
            />
          )}

          <footer className="page-footer">
            <span>© 2026 LendingLab · A loan origination demo</span>
            <span>Role: {role} · Rules are visible for review.</span>
          </footer>
        </main>
        <FaqAssistant />
      </div>

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          onClick={() => {
            if (!busy) setConfirmAction(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <AlertTriangle size={20} />
              </span>
              <div className="space-y-1.5">
                <h3
                  id="confirm-dialog-title"
                  className="text-base font-semibold text-slate-900"
                >
                  {confirmAction.type === "single"
                    ? "Delete application?"
                    : "Clear demo/test records?"}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {confirmAction.type === "single" ? (
                    <>
                      This will permanently remove the application for{" "}
                      <strong className="font-semibold text-slate-900">
                        {confirmAction.record.application.fullName}
                      </strong>
                      . This action cannot be undone.
                    </>
                  ) : (
                    "Remove all seeded demo/test records? Real submitted applications will not be deleted."
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                className="outline-button"
                disabled={busy}
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                onClick={() => {
                  if (confirmAction.type === "single") {
                    void executeDeleteRecord(confirmAction.record);
                  } else {
                    void executeClearDemoRecords();
                  }
                }}
              >
                <Trash2 size={15} />
                {busy
                  ? "Removing…"
                  : confirmAction.type === "single"
                    ? "Delete application"
                    : "Clear demo records"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toast && (
        <div
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-lg"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}