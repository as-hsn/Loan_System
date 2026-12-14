import type { LoanApplication } from '../models/LoanApplication'
import type { ProductRules } from '../models/LoanProduct'
import { PRODUCTS } from '../models/LoanProduct'
import type { DecisionResult } from '../models/DecisionResult'
import { CreditScoreHandler, IncomeAndDtiHandler, CollateralAndLtvHandler, AffordabilityAndDecisionHandler, type EvaluationContext } from '../chain/EvaluationHandler'

// Template method: subclasses supply policy and pricing; the processing skeleton stays fixed.
export abstract class LoanProcessor {
  protected abstract getProductRules(): ProductRules
  protected abstract calculateAnnualRate(application: LoanApplication): number
  process(application: LoanApplication): DecisionResult {
    const rules = this.getProductRules(); const a = application.input
    if (a.product !== rules.product) throw new Error('Loan product does not match processor.')
    const annualRate = this.calculateAnnualRate(application); const monthlyRate = annualRate / 12
    const emi = monthlyRate === 0 ? a.loanAmount / a.tenureMonths : a.loanAmount * monthlyRate / (1 - Math.pow(1 + monthlyRate, -a.tenureMonths))
    const income = a.monthlyIncome + (a.coApplicant?.income ?? 0)
    const context: EvaluationContext = { rules, annualRate, emi, dti: income > 0 ? (a.monthlyDebt + emi) / income : 999, ltv: a.collateral ? a.loanAmount / a.collateral.value : null, limit: Math.max(0, income * rules.maxDti - a.monthlyDebt), audit: [] }
    const chain = new CreditScoreHandler(); chain.setNext(new IncomeAndDtiHandler()).setNext(new CollateralAndLtvHandler()).setNext(new AffordabilityAndDecisionHandler()); chain.handle(application, context)
    const failures = context.audit.filter(e => e.status === 'fail'); const referrals = context.audit.filter(e => e.status === 'refer')
    const decision = failures.length ? 'Decline' : referrals.length ? 'Refer to Underwriter' : 'Approve'
    const reasons = failures.length ? failures.map(e => e.reason) : referrals.length ? referrals.map(e => e.reason) : ['All product eligibility and affordability checks passed.']
    return Object.freeze({ decision, reasons: Object.freeze(reasons), annualRate, monthlyInstalment: Math.round(emi * 100) / 100, dti: context.dti, ltv: context.ltv, affordabilityLimit: Math.round(context.limit * 100) / 100, audit: Object.freeze([...context.audit]) })
  }
  protected scoreAdjustment(a: LoanApplication) { return a.input.creditScore >= 740 ? 0 : a.input.creditScore >= 700 ? 0.01 : 0.02 }
}
// Inheritance and polymorphism: each product defines its own policy and pricing.
export class PersonalLoanProcessor extends LoanProcessor { protected getProductRules() { return PRODUCTS.personal } protected calculateAnnualRate(a: LoanApplication) { return PRODUCTS.personal.baseRate + this.scoreAdjustment(a) } }
export class AutoLoanProcessor extends LoanProcessor { protected getProductRules() { return PRODUCTS.auto } protected calculateAnnualRate(a: LoanApplication) { return PRODUCTS.auto.baseRate + this.scoreAdjustment(a) + (a.input.tenureMonths > 60 ? 0.005 : 0) } }
export class HomeLoanProcessor extends LoanProcessor { protected getProductRules() { return PRODUCTS.home } protected calculateAnnualRate(a: LoanApplication) { return PRODUCTS.home.baseRate + this.scoreAdjustment(a) + (a.input.tenureMonths > 240 ? 0.0025 : 0) } }
