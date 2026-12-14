export type ProductType = 'personal' | 'auto' | 'home'
export type Employment = 'employed' | 'self-employed' | 'unemployed' | 'retired'
export interface Collateral { description: string; value: number }
export interface CoApplicant { name: string; income: number; creditScore: number }
export interface ApplicationInput {
  product: ProductType; fullName: string; age: number; monthlyIncome: number; employment: Employment;
  creditScore: number; loanAmount: number; tenureMonths: number; monthlyDebt: number;
  collateral?: Collateral; coApplicant?: CoApplicant
}

// Encapsulation: the validated input is copied and frozen before it enters the domain.
export class LoanApplication {
  private readonly data: Readonly<ApplicationInput>
  constructor(input: ApplicationInput) {
    this.data = Object.freeze({ ...input, collateral: input.collateral && Object.freeze({ ...input.collateral }), coApplicant: input.coApplicant && Object.freeze({ ...input.coApplicant }) })
  }
  get input(): Readonly<ApplicationInput> { return this.data }
}
