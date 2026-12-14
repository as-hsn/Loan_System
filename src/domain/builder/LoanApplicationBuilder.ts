import { LoanApplication, type ApplicationInput, type ProductType, type Employment, type CoApplicant, type Collateral } from '../models/LoanApplication'

// Builder: all construction paths share the same invariant checks.
export class LoanApplicationBuilder {
  private values: Partial<ApplicationInput> = {}
  product(value: ProductType) { this.values.product = value; return this }
  applicant(fullName: string, age: number, monthlyIncome: number, employment: Employment, creditScore: number) { Object.assign(this.values, { fullName, age, monthlyIncome, employment, creditScore }); return this }
  loan(loanAmount: number, tenureMonths: number, monthlyDebt: number) { Object.assign(this.values, { loanAmount, tenureMonths, monthlyDebt }); return this }
  collateral(value?: Collateral) { this.values.collateral = value; return this }
  coApplicant(value?: CoApplicant) { this.values.coApplicant = value; return this }
  build(): LoanApplication {
    const v = this.values
    const number = (n: unknown, min: number, max: number, integer = false) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n))
    if (!['personal', 'auto', 'home'].includes(v.product as string)) throw new Error('Choose a valid loan product.')
    if (typeof v.fullName !== 'string' || !v.fullName.trim() || v.fullName.trim().length > 100) throw new Error('Enter an applicant name of up to 100 characters.')
    if (!number(v.age, 18, 100, true)) throw new Error('Age must be a whole number between 18 and 100.')
    if (!number(v.monthlyIncome, 0, 100000000) || !number(v.monthlyDebt, 0, 100000000)) throw new Error('Income and existing debt must be valid non-negative amounts.')
    if (!['employed', 'self-employed', 'unemployed', 'retired'].includes(v.employment as string)) throw new Error('Choose a valid employment status.')
    if (!number(v.creditScore, 300, 850, true)) throw new Error('Credit score must be a whole number from 300 to 850.')
    if (!number(v.loanAmount, 1, 100000000) || !number(v.tenureMonths, 1, 480, true)) throw new Error('Enter a valid loan amount and a whole-number tenure between 1 and 480 months.')
    if (v.collateral && (typeof v.collateral.description !== 'string' || !v.collateral.description.trim() || v.collateral.description.length > 200 || !number(v.collateral.value, 1, 1000000000))) throw new Error('Collateral needs a description and a positive value.')
    if (v.coApplicant && (typeof v.coApplicant.name !== 'string' || !v.coApplicant.name.trim() || v.coApplicant.name.length > 100 || !number(v.coApplicant.income, 0, 100000000) || !number(v.coApplicant.creditScore, 300, 850, true))) throw new Error('Enter a valid co-applicant name, income, and credit score.')
    return new LoanApplication({ ...(v as ApplicationInput), fullName: v.fullName.trim() })
  }
  static from(input: ApplicationInput) {
    if (!input || typeof input !== 'object') throw new Error('Application data is required.')
    return new LoanApplicationBuilder().product(input.product).applicant(input.fullName, input.age, input.monthlyIncome, input.employment, input.creditScore).loan(input.loanAmount, input.tenureMonths, input.monthlyDebt).collateral(input.collateral).coApplicant(input.coApplicant).build()
  }
}
