"use client";
import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  UserRound,
  WalletCards,
  Landmark,
  Plus,
  Minus,
} from "lucide-react";
import type {
  ApplicationInput,
  ProductType,
} from "../domain/models/LoanApplication";
import { DEMO_CASES } from "../db/demo-data";
import { PRODUCTS } from "../domain/models/LoanProduct";
import { currency } from "./DecisionDetails";

const initial: ApplicationInput = {
  product: "personal",
  fullName: "",
  age: 25,
  monthlyIncome: 0,
  employment: "employed",
  creditScore: 700,
  loanAmount: 0,
  tenureMonths: 36,
  monthlyDebt: 0,
};
const products: {
  id: ProductType;
  label: string;
  caption: string;
  Icon: typeof UserRound;
}[] = [
  {
    id: "personal",
    label: "Personal loan",
    caption: "For life’s plans",
    Icon: UserRound,
  },
  {
    id: "auto",
    label: "Auto loan",
    caption: "For the road ahead",
    Icon: WalletCards,
  },
  {
    id: "home",
    label: "Home loan",
    caption: "For a place to call home",
    Icon: Landmark,
  },
];
export function IntakeForm({
  onSubmit,
  busy,
  initialApplication,
}: {
  onSubmit: (input: ApplicationInput) => Promise<void>;
  busy: boolean;
  initialApplication?: ApplicationInput;
}) {
  const starting = initialApplication
    ? structuredClone(initialApplication)
    : initial;

  const [form, setForm] = useState<ApplicationInput>(starting);
  const [ageInput, setAgeInput] = useState<string>(String(starting.age));
  const [creditInput, setCreditInput] = useState<string>(
    String(starting.creditScore),
  );
  const [tenureInput, setTenureInput] = useState<string>(
    String(starting.tenureMonths),
  );
  const [debtInput, setDebtInput] = useState<string>(
    String(starting.monthlyDebt),
  );
  const [collateral, setCollateral] = useState(!!starting.collateral);
  const [coApplicant, setCoApplicant] = useState(!!starting.coApplicant);

  const update = <K extends keyof ApplicationInput>(
    key: K,
    value: ApplicationInput[K],
  ) => setForm((current) => ({ ...current, [key]: value }));

  function resetForm() {
    const base = structuredClone(initial);
    setForm(base);
    setAgeInput(String(base.age));
    setCreditInput(String(base.creditScore));
    setTenureInput(String(base.tenureMonths));
    setDebtInput(String(base.monthlyDebt));
    setCollateral(false);
    setCoApplicant(false);
  }

  function handleAgeChange(raw: string) {
    setAgeInput(raw);
    const parsed = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(parsed)) {
      update("age", parsed);
    }
  }

  function handleAgeBlur() {
    const trimmed = ageInput.trim();
    if (trimmed === "" || !Number.isFinite(Number(trimmed))) {
      setAgeInput(String(form.age));
      return;
    }
    const num = Math.trunc(Number(trimmed));
    update("age", num);
    setAgeInput(String(num));
  }

  function handleCreditChange(raw: string) {
    setCreditInput(raw);
    const parsed = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(parsed)) {
      update("creditScore", parsed);
    }
  }

  function handleCreditBlur() {
    const trimmed = creditInput.trim();
    if (trimmed === "" || !Number.isFinite(Number(trimmed))) {
      setCreditInput(String(form.creditScore));
      return;
    }
    const num = Math.trunc(Number(trimmed));
    update("creditScore", num);
    setCreditInput(String(num));
  }

  function handleTenureChange(raw: string) {
    setTenureInput(raw);
    const parsed = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(parsed)) {
      update("tenureMonths", parsed);
    }
  }

  function handleTenureBlur() {
    const trimmed = tenureInput.trim();
    if (trimmed === "" || !Number.isFinite(Number(trimmed))) {
      setTenureInput(String(form.tenureMonths));
      return;
    }
    const num = Math.trunc(Number(trimmed));
    update("tenureMonths", num);
    setTenureInput(String(num));
  }

  function handleDebtChange(raw: string) {
    setDebtInput(raw);
    const parsed = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(parsed)) {
      update("monthlyDebt", parsed);
    }
  }

  function handleDebtBlur() {
    const trimmed = debtInput.trim();
    if (trimmed === "" || !Number.isFinite(Number(trimmed))) {
      setDebtInput(String(form.monthlyDebt));
      return;
    }
    const num = Number(trimmed);
    update("monthlyDebt", num);
    setDebtInput(String(num));
  }

  function preset(index: string) {
    if (index === "") return;
    const selected = DEMO_CASES[Number(index)];
    setForm(structuredClone(selected));
    setAgeInput(String(selected.age));
    setCreditInput(String(selected.creditScore));
    setTenureInput(String(selected.tenureMonths));
    setDebtInput(String(selected.monthlyDebt));
    setCollateral(!!selected.collateral);
    setCoApplicant(!!selected.coApplicant);
  }
  const productRules = PRODUCTS[form.product];
  const scoreAdjustment =
    form.creditScore >= 740 ? 0 : form.creditScore >= 700 ? 0.01 : 0.02;
  const termAdjustment =
    form.product === "auto" && form.tenureMonths > 60
      ? 0.005
      : form.product === "home" && form.tenureMonths > 240
        ? 0.0025
        : 0;
  const annualRate = productRules.baseRate + scoreAdjustment + termAdjustment;
  const monthlyRate = annualRate / 12;
  const growth = Math.pow(1 + monthlyRate, Math.max(1, form.tenureMonths));
  const emi =
    form.loanAmount > 0
      ? monthlyRate === 0
        ? form.loanAmount / Math.max(1, form.tenureMonths)
        : (form.loanAmount * monthlyRate * growth) / (growth - 1)
      : 0;
  const totalIncome =
    form.monthlyIncome + (coApplicant ? (form.coApplicant?.income ?? 0) : 0);
  const dti = totalIncome > 0 ? (form.monthlyDebt + emi) / totalIncome : null;
  const ltv =
    form.collateral?.value && form.collateral.value > 0
      ? form.loanAmount / form.collateral.value
      : null;
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const finalAge =
          ageInput.trim() !== "" && Number.isFinite(Number(ageInput))
            ? Math.trunc(Number(ageInput))
            : form.age;
        const finalCredit =
          creditInput.trim() !== "" && Number.isFinite(Number(creditInput))
            ? Math.trunc(Number(creditInput))
            : form.creditScore;
        const finalTenure =
          tenureInput.trim() !== "" && Number.isFinite(Number(tenureInput))
            ? Math.trunc(Number(tenureInput))
            : form.tenureMonths;
        const finalDebt =
          debtInput.trim() !== "" && Number.isFinite(Number(debtInput))
            ? Number(debtInput)
            : form.monthlyDebt;
        try {
          await onSubmit({
            ...form,
            age: finalAge,
            creditScore: finalCredit,
            tenureMonths: finalTenure,
            monthlyDebt: finalDebt,
            collateral: collateral ? form.collateral : undefined,
            coApplicant: coApplicant ? form.coApplicant : undefined,
          });
          resetForm();
        } catch {
          // Keep user input if submission fails.
        }
      }}
    >
      <div className="section-heading">
        <div>
          <span className="eyebrow">APPLICATION DETAILS</span>
          <h2>Let’s get started</h2>
          <p>Enter the details below to evaluate an application.</p>
        </div>
        <label className="preset-label">
          <span className="sr-only">Load a sample preset</span>
          <select
            defaultValue=""
            onChange={(e) => {
              preset(e.target.value);
              e.target.value = "";
            }}
          >
            <option value="">Load a sample</option>
            <option value="0">Approved · Personal</option>
            <option value="1">Referred · Auto</option>
            <option value="2">Declined · Home</option>
          </select>
          <ChevronDown size={15} />
        </label>
      </div>
      <fieldset className="product-field">
        <legend>Choose a loan product</legend>
        <div className="product-grid">
          {products.map(({ id, label, caption, Icon }) => (
            <label
              key={id}
              className={`product-option ${form.product === id ? "selected" : ""}`}
            >
              <input
                type="radio"
                name="product"
                checked={form.product === id}
                onChange={() => update("product", id)}
              />
              <span className="product-icon">
                <Icon size={19} />
              </span>
              <span>
                <strong>{label}</strong>
                <small>{caption}</small>
              </span>
              <span className="radio-dot" />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-divider" />
      <div className="form-section-title">
        <span className="step-icon">
          <UserRound size={17} />
        </span>
        <div>
          <h3>Applicant information</h3>
          <p>Tell us a little about the applicant.</p>
        </div>
      </div>
      <div className="fields-grid">
        <label className="field field-wide">
          Full name
          <input
            required
            maxLength={100}
            value={form.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            placeholder="Full Name"
          />
        </label>
        <label className="field">
          Age
          <input
            required
            type="number"
            min="18"
            max="100"
            value={ageInput}
            placeholder="Age"
            onChange={(e) => handleAgeChange(e.target.value)}
            onBlur={handleAgeBlur}
          />
        </label>
        <label className="field">
          Employment status
          <select
            value={form.employment}
            onChange={(e) =>
              update(
                "employment",
                e.target.value as ApplicationInput["employment"],
              )
            }
          >
            <option value="employed">Employed</option>
            <option value="self-employed">Self-employed</option>
            <option value="retired">Retired</option>
            <option value="unemployed">Unemployed</option>
          </select>
        </label>
        <label className="field">
          Monthly income{" "}
          <span className="input-wrap">
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.monthlyIncome || ""}
              onChange={(e) => update("monthlyIncome", Number(e.target.value))}
              placeholder="PKR 0.00"
            />
          </span>
        </label>
        <label className="field">
          Credit score
          <input
            required
            type="number"
            min="300"
            max="850"
            value={creditInput}
            placeholder="700"
            onChange={(e) => handleCreditChange(e.target.value)}
            onBlur={handleCreditBlur}
          />
        </label>
      </div>
      <div className="form-divider" />
      <div className="form-section-title">
        <span className="step-icon">
          <WalletCards size={17} />
        </span>
        <div>
          <h3>Loan information</h3>
          <p>A few details about the requested loan.</p>
        </div>
      </div>
      <div className="fields-grid three">
        <label className="field">
          Loan amount
          <input
            required
            type="number"
            min="1"
            step="0.01"
            value={form.loanAmount || ""}
            onChange={(e) => update("loanAmount", Number(e.target.value))}
            placeholder="PKR 0.00"
          />
        </label>
        <label className="field">
          Tenure (months)
          <input
            required
            type="number"
            min="1"
            max="480"
            value={tenureInput}
            placeholder="36"
            onChange={(e) => handleTenureChange(e.target.value)}
            onBlur={handleTenureBlur}
          />
        </label>
        <label className="field">
          Existing monthly debt
          <input
            required
            type="number"
            min="0"
            step="0.01"
            value={debtInput}
            placeholder="PKR 0.00"
            onChange={(e) => handleDebtChange(e.target.value)}
            onBlur={handleDebtBlur}
          />
        </label>
      </div>
      <div className="optional-list">
        <div>
          <button
            type="button"
            className="optional-toggle"
            onClick={() => {
              setCollateral(!collateral);
              if (!collateral && !form.collateral)
                update("collateral", { description: "", value: 0 });
            }}
            aria-expanded={collateral}
          >
            <span>{collateral ? <Minus size={16} /> : <Plus size={16} />}</span>{" "}
            Add collateral details{" "}
            <small>
              Optional
              {form.product !== "personal" && " · required for secured loans"}
            </small>
          </button>
          {collateral && (
            <div className="fields-grid optional-fields">
              <label className="field">
                Collateral description
                <input
                  required
                  value={form.collateral?.description ?? ""}
                  onChange={(e) =>
                    update("collateral", {
                      description: e.target.value,
                      value: form.collateral?.value ?? 0,
                    })
                  }
                  placeholder="e.g. Vehicle or property"
                />
              </label>
              <label className="field">
                Estimated value (PKR)
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.collateral?.value || ""}
                  onChange={(e) =>
                    update("collateral", {
                      description: form.collateral?.description ?? "",
                      value: Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>
          )}
        </div>
        <div>
          <button
            type="button"
            className="optional-toggle"
            onClick={() => {
              setCoApplicant(!coApplicant);
              if (!coApplicant && !form.coApplicant)
                update("coApplicant", {
                  name: "",
                  income: 0,
                  creditScore: 700,
                });
            }}
            aria-expanded={coApplicant}
          >
            <span>
              {coApplicant ? <Minus size={16} /> : <Plus size={16} />}
            </span>{" "}
            Add a co-applicant <small>Optional</small>
          </button>
          {coApplicant && (
            <div className="fields-grid three optional-fields">
              <label className="field">
                Full name
                <input
                  required
                  value={form.coApplicant?.name ?? ""}
                  onChange={(e) =>
                    update("coApplicant", {
                      name: e.target.value,
                      income: form.coApplicant?.income ?? 0,
                      creditScore: form.coApplicant?.creditScore ?? 700,
                    })
                  }
                />
              </label>
              <label className="field">
                Monthly income (PKR)
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.coApplicant?.income ?? 0}
                  onChange={(e) =>
                    update("coApplicant", {
                      name: form.coApplicant?.name ?? "",
                      income: Number(e.target.value),
                      creditScore: form.coApplicant?.creditScore ?? 700,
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
                  value={form.coApplicant?.creditScore ?? 700}
                  onChange={(e) =>
                    update("coApplicant", {
                      name: form.coApplicant?.name ?? "",
                      income: form.coApplicant?.income ?? 0,
                      creditScore: Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>
          )}
        </div>
      </div>
      <section
        className="affordability-preview"
        aria-live="polite"
        aria-label="Live affordability preview"
      >
        <div className="preview-heading">
          <div>
            <span className="eyebrow">LIVE ESTIMATE</span>
            <h3>Affordability preview</h3>
          </div>
          <small>
            {productRules.label} · {(annualRate * 100).toFixed(2)}% estimated
            APR
          </small>
        </div>
        <div className="preview-metrics">
          <div>
            <span>Estimated monthly instalment</span>
            <strong>{currency(emi)}</strong>
          </div>
          <div>
            <span>Debt-to-income</span>
            <strong>
              {dti === null ? "Enter income" : `${(dti * 100).toFixed(1)}%`}
            </strong>
            <small
              className={
                dti === null
                  ? ""
                  : dti <= productRules.maxDti
                    ? "metric-pass"
                    : "metric-fail"
              }
            >
              {dti === null
                ? "Based on monthly income"
                : `Limit ${(productRules.maxDti * 100).toFixed(0)}% · ${dti <= productRules.maxDti ? "within limit" : "over limit"}`}
            </small>
          </div>
          <div>
            <span>Loan-to-value</span>
            <strong>
              {productRules.maxLtv === null
                ? "Not applicable"
                : ltv === null
                  ? "Add collateral"
                  : `${(ltv * 100).toFixed(1)}%`}
            </strong>
            <small
              className={
                ltv === null || productRules.maxLtv === null
                  ? ""
                  : ltv <= productRules.maxLtv
                    ? "metric-pass"
                    : "metric-fail"
              }
            >
              {productRules.maxLtv === null
                ? "No product threshold"
                : ltv === null
                  ? `Limit ${(productRules.maxLtv * 100).toFixed(0)}%`
                  : `Limit ${(productRules.maxLtv * 100).toFixed(0)}% · ${ltv <= productRules.maxLtv ? "within limit" : "over limit"}`}
            </small>
          </div>
        </div>
        <p>
          Estimates use the selected product rate and include this payment plus
          existing monthly debt.
        </p>
      </section>
      <div className="form-footer">
        <p>All fields are required unless marked optional.</p>
        <button className="primary-button" type="submit" disabled={busy}>
          {busy ? "Evaluating…" : "Evaluate application"}{" "}
          <ArrowRight size={16} />
        </button>
      </div>
    </form>
  );
}