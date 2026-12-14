import type { ProductType } from './LoanApplication'
export interface ProductRules { product: ProductType; label: string; minAge: number; maxAge: number; minCredit: number; minIncome: number; maxDti: number; maxLtv: number | null; minTenure: number; maxTenure: number; baseRate: number }
export const PRODUCTS: Record<ProductType, ProductRules> = {
  personal: { product: 'personal', label: 'Personal Loan', minAge: 21, maxAge: 60, minCredit: 650, minIncome: 2500, maxDti: 0.4, maxLtv: null, minTenure: 12, maxTenure: 60, baseRate: 0.109 },
  auto: { product: 'auto', label: 'Auto Loan', minAge: 21, maxAge: 60, minCredit: 620, minIncome: 3000, maxDti: 0.38, maxLtv: 0.8, minTenure: 12, maxTenure: 84, baseRate: 0.074 },
  home: { product: 'home', label: 'Home Loan', minAge: 21, maxAge: 60, minCredit: 680, minIncome: 5000, maxDti: 0.36, maxLtv: 0.8, minTenure: 60, maxTenure: 360, baseRate: 0.059 },
}
