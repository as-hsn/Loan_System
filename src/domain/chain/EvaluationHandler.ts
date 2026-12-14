import type { LoanApplication } from '../models/LoanApplication'
import type { ProductRules } from '../models/LoanProduct'
import type { AuditLogEntry, RuleStatus } from '../models/DecisionResult'
import { AgeSpecification, CreditSpecification, IncomeSpecification, TenureSpecification, DtiSpecification, LtvSpecification } from '../specifications/Specification'

export interface EvaluationContext { rules: ProductRules; annualRate: number; emi: number; dti: number; ltv: number | null; limit: number; audit: AuditLogEntry[] }
export interface EvaluationHandler { setNext(next: EvaluationHandler): EvaluationHandler; handle(application: LoanApplication, context: EvaluationContext): void }
// Chain of responsibility: handlers append evidence, then pass the same context onward.
abstract class Handler implements EvaluationHandler {
  private next?: EvaluationHandler
  setNext(next: EvaluationHandler) { this.next = next; return next }
  handle(a: LoanApplication, c: EvaluationContext) { this.evaluate(a, c); this.next?.handle(a, c) }
  protected abstract evaluate(a: LoanApplication, c: EvaluationContext): void
  protected log(c: EvaluationContext, rule: string, status: RuleStatus, reason: string, actual?: string, required?: string) { c.audit.push(Object.freeze({ rule, status, reason, ...(actual ? { actual } : {}), ...(required ? { required } : {}), timestamp: new Date().toISOString() })) }
}
export class CreditScoreHandler extends Handler {
  protected evaluate(a: LoanApplication, c: EvaluationContext) {
    const score = Math.min(a.input.creditScore, a.input.coApplicant?.creditScore ?? 850); const min = c.rules.minCredit
    const pass = new CreditSpecification(c.rules).isSatisfiedBy(a)
    this.log(c, 'Credit score', !pass ? 'fail' : score < min + 30 ? 'refer' : 'pass', !pass ? `Lowest applicant score ${score} is below the ${min} minimum.` : score < min + 30 ? `Score ${score} meets the minimum but is within 30 points; manual review required.` : `Lowest applicant score ${score} meets the ${min} minimum.`, String(score), `≥ ${min}`)
  }
}
export class IncomeAndDtiHandler extends Handler {
  protected evaluate(a: LoanApplication, c: EvaluationContext) {
    const i = a.input; const income = i.monthlyIncome + (i.coApplicant?.income ?? 0); const r = c.rules
    const age = new AgeSpecification(r).isSatisfiedBy(a); this.log(c, 'Age eligibility', age ? 'pass' : 'fail', age ? `Applicant is within the ${r.minAge}–${r.maxAge} age range.` : `Applicant age must be between ${r.minAge} and ${r.maxAge}.`, String(i.age), `${r.minAge}–${r.maxAge}`)
    const inc = new IncomeSpecification(r).isSatisfiedBy(a); this.log(c, 'Minimum income', inc ? 'pass' : 'fail', inc ? `Combined monthly income meets the $${r.minIncome.toLocaleString()} minimum.` : `Combined monthly income is below the $${r.minIncome.toLocaleString()} minimum.`, `$${income.toLocaleString()}`, `≥ $${r.minIncome.toLocaleString()}`)
    const tenure = new TenureSpecification(r).isSatisfiedBy(a); this.log(c, 'Loan tenure', tenure ? 'pass' : 'fail', tenure ? `${i.tenureMonths} months is within the product range.` : `Tenure must be ${r.minTenure}–${r.maxTenure} months.`, `${i.tenureMonths} months`, `${r.minTenure}–${r.maxTenure} months`)
    this.log(c, 'Employment status', i.employment === 'unemployed' ? 'refer' : 'pass', i.employment === 'unemployed' ? 'Unemployed applicants require income verification.' : `Employment status: ${i.employment}.`)
    const dtiPass = new DtiSpecification(r.maxDti).isSatisfiedBy(c.dti); this.log(c, 'Debt-to-income', dtiPass ? 'pass' : 'fail', `Projected DTI is ${(c.dti * 100).toFixed(1)}%; maximum is ${(r.maxDti * 100).toFixed(0)}%. Includes existing debt and this loan.`, `${(c.dti * 100).toFixed(1)}%`, `≤ ${(r.maxDti * 100).toFixed(0)}%`)
  }
}
export class CollateralAndLtvHandler extends Handler {
  protected evaluate(a: LoanApplication, c: EvaluationContext) {
    const max = c.rules.maxLtv
    if (max === null && !a.input.collateral) return this.log(c, 'Collateral / LTV', 'pass', 'Collateral is not required for this product.')
    if (max !== null && !a.input.collateral) return this.log(c, 'Collateral / LTV', 'fail', 'Collateral details are required for this secured product.')
    if (max === null) return this.log(c, 'Collateral / LTV', 'pass', 'Optional collateral noted; this product has no LTV limit.')
    const pass = new LtvSpecification(max).isSatisfiedBy(c.ltv!); this.log(c, 'Collateral / LTV', pass ? 'pass' : 'fail', `Loan-to-value is ${(c.ltv! * 100).toFixed(1)}%; maximum is ${(max * 100).toFixed(0)}%.`, `${(c.ltv! * 100).toFixed(1)}%`, `≤ ${(max * 100).toFixed(0)}%`)
  }
}
export class AffordabilityAndDecisionHandler extends Handler {
  protected evaluate(_a: LoanApplication, c: EvaluationContext) {
    const pass = c.emi <= c.limit; this.log(c, 'Monthly affordability', pass ? 'pass' : 'fail', pass ? `Estimated payment is within the available monthly limit of $${c.limit.toFixed(2)}.` : `Estimated payment exceeds the available monthly limit of $${c.limit.toFixed(2)}.`, `$${c.emi.toFixed(2)}`, `≤ $${c.limit.toFixed(2)}`)
  }
}
