"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  CircleUser,
  LogOut,
  ShieldAlert,
} from "lucide-react";
import type { LoanRecord } from "../domain/models/DecisionResult";
import { PRODUCTS } from "../domain/models/LoanProduct";
import { AppSidebar } from "./AppSidebar";
import { DecisionBadge, DecisionDetails, currency } from "./DecisionDetails";
import { authClient } from "../lib/auth-client";
import { FaqAssistant } from "./FaqAssistant";

export function ReferralsView({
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
  const [error, setError] = useState("");

  const referredRecords = records.filter(
    (record) => record.result.decision === "Refer to Underwriter",
  );

  async function resolveReferral(
    id: string,
    decision: "Approve" | "Decline",
    note: string,
  ) {
    setError("");
    const response = await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, decision, note }),
    });
    const data = await response.json();
    if (!response.ok) {
      const msg = data.error || "Unable to resolve referral.";
      setError(msg);
      throw new Error(msg);
    }
    setRecords((current) =>
      current.map((record) => (record.id === id ? data.record : record)),
    );
    setSelected(data.record);
  }

  return (
    <div className="app-shell">
      <AppSidebar
        recordsCount={records.length}
        referredCount={referredRecords.length}
        role={role}
        userName={userName}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>Referrals</strong>
          </div>
          <div className="top-actions">
            <span className="storage-badge">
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
              type="button"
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
                <span /> UNDERWRITING QUEUE
              </div>
              <h1>Referred applications</h1>
              <p>
                Inspect applications routed to underwriting and record final
                decisions with an audit note.
              </p>
            </div>
          </div>

          {error && (
            <div className="error-banner" role="status">
              {error}
            </div>
          )}

          <section className="main-card history-card">
            <div className="section-heading">
              <div>
                <span className="eyebrow">PENDING REVIEW</span>
                <h2>Referral queue ({referredRecords.length})</h2>
                <p>Select any referred application to review rule evidence.</p>
              </div>
            </div>

            {referredRecords.length > 0 ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>APPLICANT</th>
                      <th>PRODUCT</th>
                      <th>LOAN AMOUNT</th>
                      <th>STATUS</th>
                      <th>SUBMITTED</th>
                      <th>
                        <span className="sr-only">Inspect</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {referredRecords.map((record) => (
                      <tr key={record.id}>
                        <td>
                          <button
                            type="button"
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
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={`Inspect ${record.application.fullName}`}
                            onClick={() => setSelected(record)}
                          >
                            <ChevronRight size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <ShieldAlert size={25} />
                <strong>No referred applications right now</strong>
                <p>
                  Applications flagged for manual review will appear here
                  automatically.
                </p>
                <Link href="/applications" className="text-link">
                  View all applications <ArrowRight size={15} />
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
    </div>
  );
}