import type { ApplicationInput } from '../domain/models/LoanApplication'
export const DEMO_CASES: ApplicationInput[] = [
  { product: 'personal', fullName: 'Olivia', age: 34, monthlyIncome: 7800, employment: 'employed', creditScore: 765, loanAmount: 18000, tenureMonths: 48, monthlyDebt: 350 },
  { product: 'auto', fullName: 'Heer', age: 29, monthlyIncome: 5200, employment: 'employed', creditScore: 635, loanAmount: 24000, tenureMonths: 60, monthlyDebt: 250, collateral: { description: '2023 vehicle', value: 32000 } },
  { product: 'home', fullName: 'Noor', age: 42, monthlyIncome: 4200, employment: 'self-employed', creditScore: 610, loanAmount: 360000, tenureMonths: 360, monthlyDebt: 900, collateral: { description: 'Residential property', value: 400000 } },
]
