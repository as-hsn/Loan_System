"use client";

import { useState } from "react";
import {
  Check,
  X,
  AlertTriangle,
  ArrowUpRight,
  ClipboardList,
  Printer,
  ShieldCheck,
} from "lucide-react";
import type { LoanRecord } from "../domain/models/DecisionResult";
import { PRODUCTS } from "../domain/models/LoanProduct";

export const currency = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 2,
  }).format(n);
export function DecisionBadge({
  decision,
}: {
  decision: LoanRecord["result"]["decision"];
}) {
  return (
    <span
      className={`badge ${decision === "Approve" ? "approved" : decision === "Decline" ? "declined" : "referred"}`}
    >
      <span className="status-dot" />
      {decision === "Approve"
        ? "Approved"
        : decision === "Decline"
          ? "Declined"
          : "Referred"}
    </span>
  );
}

export function DecisionDetails({
  record,
  role,
  onResolve,
}: {
  record: LoanRecord;
  role: string;
  onResolve: (
    id: string,
    decision: "Approve" | "Decline",
    note: string,
  ) => Promise<void>;
}) {
  const { application: applicant, result } = record;
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const product = PRODUCTS[applicant.product];
  async function resolve(decision: "Approve" | "Decline") {
    setBusy(true);
    setError("");
    try {
      await onResolve(record.id, decision, note);
      setNote("");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to resolve referral.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="result-panel" aria-label="Decision details">
      <div className="result-head">
        <div>
          <span className="eyebrow">EVALUATION SUMMARY</span>
          <h2>Decision summary</h2>
          <p>
            {applicant.fullName} · {product.label}
          </p>
        </div>
        <DecisionBadge decision={result.decision} />
      </div>
      <div className="decision-message">
        <span className="decision-message-icon">
          <ArrowUpRight size={19} />
        </span>
        <div>
          <strong>
            {result.decision === "Approve"
              ? "Application approved."
              : result.decision === "Decline"
                ? "Application declined."
                : "Underwriter review required."}
          </strong>
          <p>{result.reasons.join(" ")}</p>
        </div>
      </div>
      <div className="metric-grid">
        <div>
          <span>Monthly instalment</span>
          <strong>{currency(result.monthlyInstalment)}</strong>
          <small>at {(result.annualRate * 100).toFixed(2)}% annual rate</small>
        </div>
        <div>
          <span>Debt-to-income</span>
          <strong>{(result.dti * 100).toFixed(1)}%</strong>
          <small>product limit {(product.maxDti * 100).toFixed(0)}%</small>
        </div>
        <div>
          <span>Loan-to-value</span>
          <strong>
            {result.ltv === null ? "—" : `${(result.ltv * 100).toFixed(1)}%`}
          </strong>
          <small>
            {product.maxLtv === null
              ? "not applicable"
              : `product limit ${(product.maxLtv * 100).toFixed(0)}%`}
          </small>
        </div>
        <div>
          <span>Affordability limit</span>
          <strong>{currency(result.affordabilityLimit)}</strong>
          <small>available monthly</small>
        </div>
      </div>
      <div className="result-actions">
        <button className="outline-button" onClick={() => window.print()}>
          <Printer size={15} /> Print / View Summary
        </button>
      </div>
      {role === "Underwriter" && result.decision === "Refer to Underwriter" && (
        <div className="underwriter-actions">
          <div className="side-title">
            <span className="side-title-icon">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h3>Underwriter resolution</h3>
              <p>Add a brief note to the permanent audit trail.</p>
            </div>
          </div>
          <label className="field">
            Decision note
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              minLength={3}
              maxLength={300}
              required
              placeholder="Explain the resolution (3–300 characters)"
            />
          </label>
          <div className="resolution-buttons">
            <button
              className="primary-button"
              disabled={busy || note.trim().length < 3}
              onClick={() => void resolve("Approve")}
            >
              Approve Referral
            </button>
            <button
              className="danger-outline"
              disabled={busy || note.trim().length < 3}
              onClick={() => void resolve("Decline")}
            >
              Decline Referral
            </button>
          </div>
          {error && (
            <p className="error-banner" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
      <div className="audit-header">
        <div>
          <span className="eyebrow">WHY THIS DECISION</span>
          <h3>
            <ClipboardList size={18} /> Rule evaluation
          </h3>
        </div>
        <span>{result.audit.length} checks</span>
      </div>
      <div className="audit-list">
        {result.audit.map((entry, index) => (
          <div className="audit-item" key={`${entry.rule}-${index}`}>
            <span className={`audit-icon ${entry.status}`}>
              {entry.status === "pass" ? (
                <Check size={15} />
              ) : entry.status === "fail" ? (
                <X size={15} />
              ) : (
                <AlertTriangle size={15} />
              )}
            </span>
            <div>
              <strong>{entry.rule}</strong>
              {(entry.actual || entry.required) && (
                <p className="audit-metrics">
                  <span>Actual: {entry.actual ?? "—"}</span>
                  <span>Required: {entry.required ?? "—"}</span>
                </p>
              )}
              <p>{entry.reason}</p>
              <time dateTime={entry.timestamp}>
                {new Date(entry.timestamp).toLocaleString()}
              </time>
            </div>
            <span className={`audit-status ${entry.status}`}>
              {entry.status === "pass"
                ? "Passed"
                : entry.status === "fail"
                  ? "Failed"
                  : "Referred"}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
