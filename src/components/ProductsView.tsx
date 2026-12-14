"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleUser,
  LogOut,
  XCircle,
} from "lucide-react";
import { PRODUCTS, type ProductRules } from "../domain/models/LoanProduct";
import type { ProductType } from "../domain/models/LoanApplication";
import { AppSidebar } from "./AppSidebar";
import { currency } from "./DecisionDetails";
import { authClient } from "../lib/auth-client";
import { FaqAssistant } from "./FaqAssistant";

function evaluateProductFit(
  rules: ProductRules,
  params: {
    age: number;
    monthlyIncome: number;
    creditScore: number;
    loanAmount: number;
    collateralValue: number;
  },
) {
  const reasons: string[] = [];

  if (params.age < rules.minAge || params.age > rules.maxAge) {
    reasons.push(`Age must be ${rules.minAge}–${rules.maxAge}`);
  }
  if (params.monthlyIncome < rules.minIncome) {
    reasons.push(`Min income ${currency(rules.minIncome)}/mo`);
  }
  if (params.creditScore < rules.minCredit) {
    reasons.push(`Min credit score ${rules.minCredit}`);
  }
  if (rules.maxLtv !== null && params.loanAmount > 0) {
    if (params.collateralValue <= 0) {
      reasons.push("Collateral value required for LTV check");
    } else {
      const ltv = params.loanAmount / params.collateralValue;
      if (ltv > rules.maxLtv) {
        reasons.push(
          `LTV ${(ltv * 100).toFixed(0)}% exceeds ${(rules.maxLtv * 100).toFixed(0)}% max`,
        );
      }
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

export function ProductsView({
  recordsCount,
  referredCount,
  role,
  userName,
  storageMode,
}: {
  recordsCount: number;
  referredCount: number;
  role: string;
  userName: string;
  storageMode: "mongo" | "local";
}) {
  const router = useRouter();

  const [ageText, setAgeText] = useState("28");
  const [incomeText, setIncomeText] = useState("5500");
  const [creditText, setCreditText] = useState("710");
  const [amountText, setAmountText] = useState("20000");
  const [collateralText, setCollateralText] = useState("30000");

  const parsed = useMemo(() => {
    return {
      age: Number(ageText) || 0,
      monthlyIncome: Number(incomeText) || 0,
      creditScore: Number(creditText) || 0,
      loanAmount: Number(amountText) || 0,
      collateralValue: Number(collateralText) || 0,
    };
  }, [ageText, incomeText, creditText, amountText, collateralText]);

  const productKeys = Object.keys(PRODUCTS) as ProductType[];

  return (
    <div className="app-shell">
      <AppSidebar
        recordsCount={recordsCount}
        referredCount={referredCount}
        role={role}
        userName={userName}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>Loan Products</strong>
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
                <span /> POLICY &amp; ELIGIBILITY
              </div>
              <h1>Loan products &amp; screener</h1>
              <p>
                Compare product thresholds and check baseline eligibility before
                submitting an application.
              </p>
            </div>
          </div>

          <section className="main-card space-y-5">
            <div className="section-heading">
              <div>
                <span className="eyebrow">QUICK ELIGIBILITY SCREENER</span>
                <h2>Check product fit</h2>
                <p>
                  Enter sample applicant figures to see which loan products pass
                  baseline thresholds.
                </p>
              </div>
            </div>

            <div className="fields-grid three">
              <label className="field">
                Age
                <input
                  type="number"
                  value={ageText}
                  onChange={(e) => setAgeText(e.target.value)}
                />
              </label>
              <label className="field">
                Monthly income
                <input
                  type="number"
                  value={incomeText}
                  onChange={(e) => setIncomeText(e.target.value)}
                />
              </label>
              <label className="field">
                Credit score
                <input
                  type="number"
                  value={creditText}
                  onChange={(e) => setCreditText(e.target.value)}
                />
              </label>
              <label className="field">
                Requested loan amount
                <input
                  type="number"
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                />
              </label>
              <label className="field">
                Collateral value (Auto / Home)
                <input
                  type="number"
                  value={collateralText}
                  onChange={(e) => setCollateralText(e.target.value)}
                />
              </label>
            </div>
          </section>

          <div className="grid gap-4 md:grid-cols-3">
            {productKeys.map((key) => {
              const rules = PRODUCTS[key];
              const fit = evaluateProductFit(rules, parsed);

              return (
                <section
                  key={rules.product}
                  className="main-card flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="eyebrow">
                          {(rules.baseRate * 100).toFixed(1)}% BASE APR
                        </span>
                        <h3 className="text-lg font-semibold mt-0.5">
                          {rules.label}
                        </h3>
                      </div>
                      {fit.eligible ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={14} /> Eligible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                          <XCircle size={14} /> Check gaps
                        </span>
                      )}
                    </div>

                    <dl className="space-y-1.5 text-xs border-t border-slate-100 pt-3">
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Age window</dt>
                        <dd className="font-semibold">
                          {rules.minAge}–{rules.maxAge} yrs
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Min monthly income</dt>
                        <dd className="font-semibold">
                          {currency(rules.minIncome)}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Min credit score</dt>
                        <dd className="font-semibold">{rules.minCredit}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Max DTI</dt>
                        <dd className="font-semibold">
                          {(rules.maxDti * 100).toFixed(0)}%
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Max LTV</dt>
                        <dd className="font-semibold">
                          {rules.maxLtv === null
                            ? "Unsecured"
                            : `${(rules.maxLtv * 100).toFixed(0)}%`}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Tenure range</dt>
                        <dd className="font-semibold">
                          {rules.minTenure}–{rules.maxTenure} mos
                        </dd>
                      </div>
                    </dl>

                    {!fit.eligible && fit.reasons.length > 0 && (
                      <ul className="list-disc pl-4 text-xs text-amber-800 space-y-1 pt-1">
                        {fit.reasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <Link href="/" className="text-link">
                    Apply for {rules.label} <ArrowRight size={15} />
                  </Link>
                </section>
              );
            })}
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