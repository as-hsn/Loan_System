"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  CircleUser,
  LogOut,
  RotateCcw,
} from "lucide-react";
import { PRODUCTS } from "../domain/models/LoanProduct";
import type { ProductType } from "../domain/models/LoanApplication";
import { AppSidebar } from "./AppSidebar";
import { currency } from "./DecisionDetails";
import { authClient } from "../lib/auth-client";
import { FaqAssistant } from "./FaqAssistant";

const DEFAULT_RATES: Record<ProductType, number> = {
  personal: 12.5,
  auto: 9.2,
  home: 7.8,
};

export function CalculatorView({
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
  const [product, setProduct] = useState<ProductType>("personal");
  const [principal, setPrincipal] = useState(25000);
  const [annualRate, setAnnualRate] = useState(
    Number((PRODUCTS.personal.baseRate * 100).toFixed(2)),
  );
  const [termMonths, setTermMonths] = useState(36);
  const [monthlyIncome, setMonthlyIncome] = useState(6500);
  const [existingDebt, setExistingDebt] = useState(400);

  function handleProductChange(nextProduct: ProductType) {
    setProduct(nextProduct);
    setAnnualRate(Number((PRODUCTS[nextProduct].baseRate * 100).toFixed(2)));
    setTermMonths((prev) =>
      Math.min(
        PRODUCTS[nextProduct].maxTenure,
        Math.max(PRODUCTS[nextProduct].minTenure, prev),
      ),
    );
  }

  function resetDefaults() {
    setProduct("personal");
    setPrincipal(25000);
    setAnnualRate(Number((PRODUCTS.personal.baseRate * 100).toFixed(2)));
    setTermMonths(36);
    setMonthlyIncome(6500);
    setExistingDebt(400);
  }

  const calc = useMemo(() => {
    const safePrincipal = Math.max(0, Number(principal) || 0);
    const safeMonths = Math.max(
      1,
      Math.min(480, Math.round(Number(termMonths) || 1)),
    );
    const monthlyRate = Math.max(0, Number(annualRate) || 0) / 100 / 12;

    let emi = 0;
    if (safePrincipal > 0) {
      if (monthlyRate === 0) {
        emi = safePrincipal / safeMonths;
      } else {
        const factor = Math.pow(1 + monthlyRate, safeMonths);
        emi = (safePrincipal * monthlyRate * factor) / (factor - 1);
      }
    }

    const totalPayment = emi * safeMonths;
    const totalInterest = Math.max(0, totalPayment - safePrincipal);
    const safeIncome = Math.max(1, Number(monthlyIncome) || 1);
    const safeDebt = Math.max(0, Number(existingDebt) || 0);
    const projectedDti = ((safeDebt + emi) / safeIncome) * 100;

    return {
      emi,
      totalInterest,
      totalPayment,
      projectedDti,
      withinTarget: projectedDti <= 40,
    };
  }, [principal, annualRate, termMonths, monthlyIncome, existingDebt]);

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
            <strong>EMI Calculator</strong>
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
                <span /> AFFORDABILITY SIMULATOR
              </div>
              <h1>EMI &amp; DTI Calculator</h1>
              <p>
                Test monthly payments and projected debt-to-income ratio before
                submitting an application.
              </p>
            </div>
            <div className="demo-actions">
              <button
                type="button"
                className="outline-button"
                onClick={resetDefaults}
              >
                <RotateCcw size={15} /> Reset inputs
              </button>
            </div>
          </div>

          <div className="content-layout">
            <section className="main-card">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">LOAN PARAMETERS</span>
                  <h2>Configure scenario</h2>
                  <p>
                    Adjust product, principal, interest rate, tenure, and
                    income.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  <span>Loan Product</span>
                  <select
                    value={product}
                    onChange={(e) =>
                      handleProductChange(e.target.value as ProductType)
                    }
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {(Object.keys(PRODUCTS) as ProductType[]).map((key) => (
                      <option key={key} value={key}>
                        {PRODUCTS[key].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  <span>Loan Amount (PKR)</span>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    value={principal}
                    onChange={(e) => setPrincipal(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  <span>Annual Interest Rate (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    step={0.1}
                    value={annualRate}
                    onChange={(e) => setAnnualRate(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  <span>Tenure (Months)</span>
                  <input
                    type="number"
                    min={6}
                    max={360}
                    step={6}
                    value={termMonths}
                    onChange={(e) => setTermMonths(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  <span>Monthly Gross Income (PKR)</span>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  <span>Existing Monthly Debt (PKR)</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={existingDebt}
                    onChange={(e) => setExistingDebt(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
            </section>

            <aside className="right-column">
              <div className="side-card space-y-4">
                <div>
                  <span className="eyebrow">ESTIMATED OUTPUT</span>
                  <h3 className="text-xl font-bold mt-1">
                    {currency(calc.emi)}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      / month
                    </span>
                  </h3>
                </div>

                <div className="space-y-2 text-sm border-t border-slate-100 pt-3">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Interest</span>
                    <strong>{currency(calc.totalInterest)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Repayment</span>
                    <strong>{currency(calc.totalPayment)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Projected DTI</span>
                    <strong>{calc.projectedDti.toFixed(1)}%</strong>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        calc.withinTarget ? "bg-emerald-600" : "bg-amber-500"
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, calc.projectedDti))}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-600">
                    {calc.withinTarget
                      ? "Projected DTI is within the 40% target threshold."
                      : "Projected DTI exceeds 40%—may trigger referral or decline."}
                  </p>
                </div>

                <Link href="/" className="text-link">
                  Proceed to New Application <ArrowRight size={15} />
                </Link>
              </div>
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
